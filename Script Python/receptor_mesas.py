import asyncio
import logging
import os
import re
import time
from logging.handlers import RotatingFileHandler
import requests
from bleak import BleakScanner

SERVER_URL = "https://holacafe.tech/api/mesas/iot/evento"
COMPANY_ID = 0xFFFF
COOLDOWN_SEGUNDOS = 8
REFRESH_SCANNER_SEG = 300  # Refresco limpio interno cada 5 min sin matar Python
FALLBACK_DELAY_SEG = 0.45  # Espera breve por paquete MESA/BAT antes de usar solo CafeMesaN

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
LOG_PATH = os.path.join(BASE_DIR, "receptor_ble.log")

# Log rotativo junto al script (ej. C:\HolaCafeBLE\receptor_ble.log)
logger = logging.getLogger("ble_receptor")
logger.setLevel(logging.INFO)
fmt = logging.Formatter("[%(asctime)s] %(message)s", "%Y-%m-%d %H:%M:%S")
fh = RotatingFileHandler(LOG_PATH, maxBytes=512_000, backupCount=2, encoding="utf-8")
fh.setFormatter(fmt)
sh = logging.StreamHandler()
sh.setFormatter(fmt)
logger.addHandler(fh)
logger.addHandler(sh)

session = requests.Session()
ultimo_envio = {}
ultima_secuencia = {}
ultima_bateria = {}
fallback_pendiente = {}


def enviar_a_servidor(mesa: int, bateria: int):
    payload = {"mesa": mesa, "estado": "pendiente", "bateria": bateria}
    for intento in range(1, 3):
        try:
            resp = session.post(SERVER_URL, json=payload, timeout=8)
            logger.info(f"[HTTP {resp.status_code}] Mesa {mesa} | Bateria {bateria}% (intento {intento})")
            if 200 <= resp.status_code < 300:
                return
        except Exception as e:
            logger.warning(f"[ERROR HTTP intento {intento}] Mesa {mesa}: {e}")
        time.sleep(1.0)


def _parsear_entero(valor: str):
    match = re.match(r"^-?\d+", valor.strip())
    if not match:
        return None
    return int(match.group(0))


def _parsear_texto_payload(texto: str):
    idx = texto.upper().find("MESA:")
    if idx == -1:
        return None
    texto_limpio = texto[idx:].strip("\x00 \r\n\t")
    if "BAT:" not in texto_limpio.upper():
        return None

    partes = {}
    for item in texto_limpio.split(";"):
        if ":" in item:
            k, v = item.split(":", 1)
            partes[k.strip().upper()] = v.strip()

    mesa = _parsear_entero(partes.get("MESA", ""))
    bateria = _parsear_entero(partes.get("BAT", ""))
    if mesa is None or bateria is None:
        return None

    bateria = max(0, min(100, bateria))
    seq = _parsear_entero(partes["SEQ"]) if "SEQ" in partes else None
    return mesa, bateria, seq, texto_limpio


def extraer_mesa_y_bateria(nombre: str, advertisement_data):
    mfg_data = advertisement_data.manufacturer_data or {}

    # 1. Revisar manufacturer_data (compatible con firmware nuevo 0xFFFF y firmware anterior sin Company ID)
    for comp_id, raw_bytes in mfg_data.items():
        candidatos = [raw_bytes]
        if isinstance(comp_id, int) and 0 <= comp_id <= 0xFFFF:
            # El firmware anterior enviaba "MESA:..." sin prefijo de 2 bytes; bleak toma "ME" como comp_id (0x454D)
            candidatos.append(comp_id.to_bytes(2, "little") + raw_bytes)

        for buffer in candidatos:
            texto = buffer.decode("utf-8", errors="ignore")
            parseado = _parsear_texto_payload(texto)
            if parseado is not None:
                mesa, bateria, seq, texto_limpio = parseado
                return mesa, bateria, seq, texto_limpio, True

    # 2. Respaldo por nombre (CafeMesa1..CafeMesa9) si no llego el payload MESA/BAT
    if nombre.startswith("CafeMesa"):
        sufijo = nombre[len("CafeMesa"):].strip()
        if sufijo.isdigit():
            return int(sufijo), None, None, f"NOMBRE:{nombre}", False

    return None


async def main():
    loop = asyncio.get_running_loop()

    def despachar_alerta(mesa: int, bateria: int, seq, etiqueta: str, rssi, origen: str):
        handle = fallback_pendiente.pop(mesa, None)
        if handle is not None:
            handle.cancel()

        ahora = time.time()
        if seq is not None and ultima_secuencia.get(mesa) == seq:
            return
        if mesa in ultimo_envio and (ahora - ultimo_envio[mesa]) < COOLDOWN_SEGUNDOS:
            return

        ultimo_envio[mesa] = ahora
        ultima_bateria[mesa] = bateria
        if seq is not None:
            ultima_secuencia[mesa] = seq

        logger.info(f"[BLE] {etiqueta} (RSSI: {rssi} dBm) [{origen}]")
        loop.run_in_executor(None, enviar_a_servidor, mesa, bateria)

    def procesar_deteccion(device, advertisement_data):
        nombre = device.name or advertisement_data.local_name or ""
        rssi = getattr(advertisement_data, "rssi", None)
        resultado = extraer_mesa_y_bateria(nombre, advertisement_data)

        if not resultado:
            if nombre.startswith("CafeMesa"):
                logger.info(
                    f"[BLE SIN PARSEAR] name='{nombre}' rssi={rssi} "
                    f"mfg={advertisement_data.manufacturer_data}"
                )
            return

        mesa, bateria, seq, origen, es_exacto = resultado
        if not (1 <= mesa <= 9):
            return

        etiqueta = nombre or f"CafeMesa{mesa} ({device.address})"
        if es_exacto:
            despachar_alerta(mesa, bateria, seq, etiqueta, rssi, origen)
            return

        # Respaldo por nombre con pequena espera para no ocultar la bateria real
        ahora = time.time()
        if mesa in ultimo_envio and (ahora - ultimo_envio[mesa]) < COOLDOWN_SEGUNDOS:
            return
        if mesa in fallback_pendiente:
            return

        def _ejecutar_fallback(m=mesa, et=etiqueta, r=rssi, orig=origen):
            fallback_pendiente.pop(m, None)
            bat = ultima_bateria.get(m, 100)
            despachar_alerta(m, bat, None, et, r, orig)

        fallback_pendiente[mesa] = loop.call_later(FALLBACK_DELAY_SEG, _ejecutar_fallback)

    def callback_ble(device, advertisement_data):
        loop.call_soon_threadsafe(procesar_deteccion, device, advertisement_data)

    logger.info("Receptor BLE iniciado (Mesas 1 a 9). Refresco interno limpio cada 5 min.")

    while True:
        try:
            async with BleakScanner(detection_callback=callback_ble):
                await asyncio.sleep(REFRESH_SCANNER_SEG)
            logger.info("[BLE] Escaner refrescado limpiamente.")
            await asyncio.sleep(1)
        except asyncio.CancelledError:
            break
        except Exception as e:
            logger.error(f"[BLE] Error en escaner: {e}. Reintentando en 5s...")
            await asyncio.sleep(5)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("Receptor BLE detenido manualmente.")
