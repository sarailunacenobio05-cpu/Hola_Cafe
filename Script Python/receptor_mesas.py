import asyncio
import logging
import os
import time
from logging.handlers import RotatingFileHandler
import requests
from bleak import BleakScanner

SERVER_URL = "https://holacafe.tech/api/mesas/iot/evento"
COMPANY_ID = 0xFFFF
COOLDOWN_SEGUNDOS = 8
REFRESH_SCANNER_SEG = 300  # Refresco limpio interno cada 5 min sin matar Python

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


def extraer_mesa_y_bateria(nombre: str, advertisement_data):
    mfg_data = advertisement_data.manufacturer_data or {}
    for comp_id, raw_bytes in mfg_data.items():
        if comp_id != COMPANY_ID and not nombre.startswith("CafeMesa"):
            continue
        texto = raw_bytes.decode("utf-8", errors="ignore")
        if "MESA:" in texto and "BAT:" in texto:
            try:
                partes = {}
                for item in texto.strip().split(";"):
                    if ":" in item:
                        k, v = item.split(":", 1)
                        partes[k.strip().upper()] = v.strip()
                mesa = int(partes["MESA"])
                bateria = max(0, min(100, int(partes["BAT"])))
                seq = int(partes["SEQ"]) if "SEQ" in partes else None
                return mesa, bateria, seq, texto
            except Exception:
                pass
    return None


async def main():
    loop = asyncio.get_running_loop()

    def callback_ble(device, advertisement_data):
        nombre = device.name or advertisement_data.local_name or ""
        resultado = extraer_mesa_y_bateria(nombre, advertisement_data)
        if not resultado:
            return

        mesa, bateria, seq, origen = resultado
        if not (1 <= mesa <= 9):
            return

        ahora = time.time()
        if seq is not None and ultima_secuencia.get(mesa) == seq:
            return
        if mesa in ultimo_envio and (ahora - ultimo_envio[mesa]) < COOLDOWN_SEGUNDOS:
            return

        ultimo_envio[mesa] = ahora
        if seq is not None:
            ultima_secuencia[mesa] = seq

        etiqueta = nombre or f"CafeMesa{mesa} ({device.address})"
        logger.info(f"[BLE] {etiqueta} (RSSI: {advertisement_data.rssi} dBm) [{origen}]")
        loop.run_in_executor(None, enviar_a_servidor, mesa, bateria)

    logger.info("Receptor BLE iniciado (Mesas 1 a 9). Refresco interno limpio cada 5 min.")
    scanner = BleakScanner(detection_callback=callback_ble)

    while True:
        try:
            await scanner.start()
            await asyncio.sleep(REFRESH_SCANNER_SEG)
            await scanner.stop()
            logger.info("[BLE] Escaner refrescado limpiamente.")
            await asyncio.sleep(1)
        except asyncio.CancelledError:
            break
        except Exception as e:
            logger.error(f"[BLE] Error en escaner: {e}. Reintentando en 5s...")
            try:
                await scanner.stop()
            except Exception:
                pass
            await asyncio.sleep(5)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("Receptor BLE detenido manualmente.")
