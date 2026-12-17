param(
    [switch]$Test,
    [switch]$TestAcentos
)

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$BaseDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ConfigPath = Join-Path $BaseDir 'config.json'
$LogPath = Join-Path $BaseDir 'impresion.log'

function Write-Log {
    param([string]$Message)
    $ts = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    $line = "[$ts] $Message"
    try {
        if ((Test-Path $LogPath) -and ((Get-Item $LogPath).Length -gt 524288)) {
            $tail = Get-Content $LogPath -Tail 200
            Set-Content -Path $LogPath -Value $tail -Encoding UTF8
        }
        Add-Content -Path $LogPath -Value $line -Encoding UTF8
    } catch {}
    if ($Test -or $TestAcentos) {
        Write-Host $line
    }
}

if (-not (Test-Path $ConfigPath)) {
    throw "No se encontro config.json en $ConfigPath"
}

$Config = Get-Content -Path $ConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
$ApiBase = ($Config.apiBaseUrl).TrimEnd('/')
$PrinterName = [string]$Config.impresora
$Cols = if ($Config.columnas) { [int]$Config.columnas } else { 48 }
$PollMs = if ($Config.pollMs) { [int]$Config.pollMs } else { 1800 }
$CutPaper = if ($null -ne $Config.cortarPapel) { [bool]$Config.cortarPapel } else { $true }
$EscPosCodepage = if ($null -ne $Config.escPosCodepage) { [int]$Config.escPosCodepage } else { 16 }
$TextEncodingId = if ($Config.textEncoding) { [int]$Config.textEncoding } else { 1252 }

# Evitar instancias duplicadas del servicio
$MutexCreated = $false
$Mutex = New-Object System.Threading.Mutex($true, 'Global\HolaCafeSilentPrintStation', [ref]$MutexCreated)
if (-not $Test -and -not $TestAcentos -and -not $MutexCreated) {
    Write-Log "Ya hay otra instancia ejecutandose. Saliendo."
    exit 0
}

Add-Type -ReferencedAssemblies @('System.Drawing') -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;

public static class RawThermalPrinter
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Ansi)]
    public class DOCINFOA
    {
        [MarshalAs(UnmanagedType.LPStr)] public string pDocName;
        [MarshalAs(UnmanagedType.LPStr)] public string pOutputFile;
        [MarshalAs(UnmanagedType.LPStr)] public string pDataType;
    }

    [DllImport("winspool.Drv", EntryPoint = "OpenPrinterA", SetLastError = true, CharSet = CharSet.Ansi, ExactSpelling = true)]
    public static extern bool OpenPrinter(string szPrinter, out IntPtr hPrinter, IntPtr pd);

    [DllImport("winspool.Drv", EntryPoint = "ClosePrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool ClosePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "StartDocPrinterA", SetLastError = true, CharSet = CharSet.Ansi, ExactSpelling = true)]
    public static extern bool StartDocPrinter(IntPtr hPrinter, int level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFOA di);

    [DllImport("winspool.Drv", EntryPoint = "EndDocPrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool EndDocPrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "StartPagePrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool StartPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "EndPagePrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool EndPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "WritePrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool WritePrinter(IntPtr hPrinter, IntPtr pBytes, int dwCount, out int dwWritten);

    public static void SendBytes(string printerName, byte[] bytes, string docName)
    {
        IntPtr hPrinter;
        if (!OpenPrinter(printerName, out hPrinter, IntPtr.Zero))
        {
            throw new Exception("No se pudo abrir la impresora '" + printerName + "'. Codigo Win32: " + Marshal.GetLastWin32Error());
        }

        try
        {
            var di = new DOCINFOA { pDocName = docName, pDataType = "RAW" };
            if (!StartDocPrinter(hPrinter, 1, di))
                throw new Exception("StartDocPrinter fallo. Codigo Win32: " + Marshal.GetLastWin32Error());

            try
            {
                if (!StartPagePrinter(hPrinter))
                    throw new Exception("StartPagePrinter fallo. Codigo Win32: " + Marshal.GetLastWin32Error());

                try
                {
                    IntPtr unmanagedBytes = Marshal.AllocCoTaskMem(bytes.Length);
                    try
                    {
                        Marshal.Copy(bytes, 0, unmanagedBytes, bytes.Length);
                        int written;
                        if (!WritePrinter(hPrinter, unmanagedBytes, bytes.Length, out written))
                            throw new Exception("WritePrinter fallo. Codigo Win32: " + Marshal.GetLastWin32Error());
                    }
                    finally
                    {
                        Marshal.FreeCoTaskMem(unmanagedBytes);
                    }
                }
                finally
                {
                    EndPagePrinter(hPrinter);
                }
            }
            finally
            {
                EndDocPrinter(hPrinter);
            }
        }
        finally
        {
            ClosePrinter(hPrinter);
        }
    }

    public static byte[] ImageToEscPosRaster(string imagePath, int targetWidthPx, int threshold)
    {
        int width = Math.Max(8, (targetWidthPx / 8) * 8);
        using (var src = new Bitmap(imagePath))
        {
            int height = Math.Max(8, (int)Math.Round((double)src.Height * width / src.Width));
            using (var bmp = new Bitmap(width, height))
            {
                using (var g = Graphics.FromImage(bmp))
                {
                    g.Clear(Color.White);
                    g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                    g.DrawImage(src, 0, 0, width, height);
                }

                int bytesPerRow = width / 8;
                var data = new List<byte>(8 + bytesPerRow * height);
                // GS v 0 m xL xH yL yH
                data.Add(0x1D);
                data.Add(0x76);
                data.Add(0x30);
                data.Add(0x00);
                data.Add((byte)(bytesPerRow & 0xFF));
                data.Add((byte)((bytesPerRow >> 8) & 0xFF));
                data.Add((byte)(height & 0xFF));
                data.Add((byte)((height >> 8) & 0xFF));

                for (int y = 0; y < height; y++)
                {
                    for (int bx = 0; bx < bytesPerRow; bx++)
                    {
                        byte b = 0;
                        for (int bit = 0; bit < 8; bit++)
                        {
                            int x = bx * 8 + bit;
                            Color c = bmp.GetPixel(x, y);
                            double lum = (0.299 * c.R) + (0.587 * c.G) + (0.114 * c.B);
                            if (c.A >= 128 && lum < threshold)
                            {
                                b |= (byte)(0x80 >> bit);
                            }
                        }
                        data.Add(b);
                    }
                }
                return data.ToArray();
            }
        }
    }
}
"@

$TextEncoding = [System.Text.Encoding]::GetEncoding($TextEncodingId)

function Sanitize-Text {
    param([string]$Text)
    if ([string]::IsNullOrEmpty($Text)) { return '' }
    $t = $Text.Replace([char]0x00B7, '-').Replace([char]0x2022, '-').Replace([char]0x00D7, 'x').Replace([char]0x2014, '-').Replace([char]0x2013, '-')
    return $t
}

$TXT_HOLA_CAFE_UPPER = "$([char]0x00A1)HOLA, CAF$([char]0x00C9)!"
$TXT_HOLA_CAFE       = "$([char]0x00A1)Hola, Caf$([char]0x00E9)!"
$TXT_DIR_1           = "Calle Reforma #15, Barrio San Lucas,"
$TXT_DIR_2           = "Cuil$([char]0x00E1)pam de Guerrero."
$TXT_GRACIAS         = "Gracias por tu visita"
$TXT_ATENDIO         = "Atendi$([char]0x00F3)"
$TXT_REVISION        = "revisi$([char]0x00F3)n"

function Format-Money {
    param([double]$Amount)
    return ('$' + ([string]::Format([System.Globalization.CultureInfo]::InvariantCulture, '{0:N2}', $Amount)))
}

function Format-Cents {
    param([double]$Cents)
    return (Format-Money ($Cents / 100.0))
}

function Format-MesaNumero {
    param([string]$Raw)
    if ([string]::IsNullOrWhiteSpace($Raw)) { return '-' }
    $clean = $Raw.Trim() -replace '^(?i)mesa\s*', '' -replace '^(?i)m(?=\d)', ''
    if ([string]::IsNullOrWhiteSpace($clean)) { return '-' }
    return $clean
}

function Add-MesaBanner {
    param($Buf, [string]$MesaNumero)
    Add-Bytes $Buf ([byte[]]@(0x1B, 0x61, 0x01, 0x1B, 0x45, 0x01, 0x1D, 0x21, 0x01))
    Add-TextLine $Buf "MESA $MesaNumero"
    Add-Bytes $Buf ([byte[]]@(0x1D, 0x21, 0x00, 0x1B, 0x45, 0x00, 0x1B, 0x61, 0x00))
    Add-Divider $Buf '-'
}

function New-EscPosBuffer {
    return (New-Object System.IO.MemoryStream)
}

function Add-Bytes {
    param([System.IO.MemoryStream]$Buf, [byte[]]$Bytes)
    if ($null -ne $Bytes -and $Bytes.Length -gt 0) {
        $Buf.Write($Bytes, 0, $Bytes.Length)
    }
}

function Add-TextLine {
    param($Buf, [string]$Text = '')
    $clean = Sanitize-Text $Text
    Add-Bytes $Buf ($TextEncoding.GetBytes($clean + "`n"))
}

function Add-Row {
    param($Buf, [string]$Left, [string]$Right, [int]$Width = $Cols)
    $l = Sanitize-Text $Left
    $r = Sanitize-Text $Right
    $maxLeft = [Math]::Max(8, $Width - $r.Length - 1)

    if ($l.Length -le $maxLeft) {
        $spaces = [Math]::Max(1, $Width - $l.Length - $r.Length)
        Add-TextLine $Buf ($l + (' ' * $spaces) + $r)
        return
    }

    # Dividir descripcion larga en varias lineas conservando el monto alineado a la derecha
    $words = $l -split '\s+'
    $lines = New-Object 'System.Collections.Generic.List[string]'
    $curr = ''
    foreach ($w in $words) {
        if ($curr.Length -eq 0) {
            $curr = $w
        } elseif (($curr.Length + 1 + $w.Length) -le $maxLeft) {
            $curr = "$curr $w"
        } else {
            [void]$lines.Add($curr)
            $curr = $w
        }
    }
    if ($curr.Length -gt 0) { [void]$lines.Add($curr) }

    for ($i = 0; $i -lt $lines.Count; $i++) {
        $ln = $lines[$i]
        if ($i -eq 0) {
            $spaces = [Math]::Max(1, $Width - $ln.Length - $r.Length)
            Add-TextLine $Buf ($ln + (' ' * $spaces) + $r)
        } else {
            Add-TextLine $Buf ("  " + $ln)
        }
    }
}

function Add-Divider {
    param($Buf, [string]$Char = '-')
    Add-TextLine $Buf ($Char * $Cols)
}

function Add-Header {
    param($Buf, [string]$Subtitle)
    # ESC @ (Init) + FS . (Cancelar modo Chino/Kanji) + ESC R 0 (ASCII base) + ESC t <codepage>
    Add-Bytes $Buf ([byte[]]@(0x1B, 0x40, 0x1C, 0x2E, 0x1B, 0x52, 0x00, 0x1B, 0x74, [byte]$EscPosCodepage))
    # Centrado
    Add-Bytes $Buf ([byte[]]@(0x1B, 0x61, 0x01))

    if ($Config.imprimirLogo -and $Config.logoArchivo) {
        $logoFullPath = Join-Path $BaseDir ([string]$Config.logoArchivo)
        if (Test-Path $logoFullPath) {
            try {
                $wPx = if ($Config.logoAnchoPx) { [int]$Config.logoAnchoPx } else { 224 }
                $th = if ($Config.logoUmbralNegro) { [int]$Config.logoUmbralNegro } else { 175 }
                $imgBytes = [RawThermalPrinter]::ImageToEscPosRaster($logoFullPath, $wPx, $th)
                Add-Bytes $Buf $imgBytes
                Add-TextLine $Buf ''
            } catch {
                Write-Log "No se pudo convertir logo.png: $($_.Exception.Message)"
            }
        }
    }

    # Negrita + Doble alto/ancho
    Add-Bytes $Buf ([byte[]]@(0x1B, 0x45, 0x01, 0x1D, 0x21, 0x11))
    Add-TextLine $Buf $TXT_HOLA_CAFE_UPPER
    # Normal
    Add-Bytes $Buf ([byte[]]@(0x1D, 0x21, 0x00, 0x1B, 0x45, 0x00))
    Add-TextLine $Buf $TXT_DIR_1
    Add-TextLine $Buf $TXT_DIR_2
    if ($Subtitle) {
        Add-TextLine $Buf $Subtitle
    }
    # Alinear izquierda
    Add-Bytes $Buf ([byte[]]@(0x1B, 0x61, 0x00))
    Add-Divider $Buf '-'
}

function Add-FooterAndCut {
    param($Buf, [string]$CodeLine, [string]$LegalLine)
    Add-Bytes $Buf ([byte[]]@(0x1B, 0x61, 0x01))
    Add-TextLine $Buf ''
    if ($CodeLine) {
        Add-Bytes $Buf ([byte[]]@(0x1B, 0x45, 0x01))
        Add-TextLine $Buf $CodeLine
        Add-Bytes $Buf ([byte[]]@(0x1B, 0x45, 0x00))
    }
    if ($LegalLine) {
        Add-TextLine $Buf $LegalLine
    }
    Add-TextLine $Buf ''
    Add-TextLine $Buf ''
    Add-TextLine $Buf ''
    if ($CutPaper) {
        # GS V 66 3 (Avance y corte parcial)
        Add-Bytes $Buf ([byte[]]@(0x1D, 0x56, 0x42, 0x03))
    }
}

function Build-ThermalTicketBytes {
    param($Data)
    $buf = New-EscPosBuffer
    $mesaNum = Format-MesaNumero ([string]$Data.mesa)
    Add-Header $buf $TXT_GRACIAS
    Add-MesaBanner $buf $mesaNum

    foreach ($it in $Data.items) {
        $cant = [int]$it.cantidad
        $nombre = [string]$it.nombre
        $pct = if ($it.descuentoProductoPct) { [double]$it.descuentoProductoPct } else { 0 }
        $label = "${cant}x $nombre"
        if ($pct -gt 0) { $label += " (-$pct%)" }
        $totalLinea = Format-Cents ($cant * [double]$it.precioCents)
        Add-Row $buf $label $totalLinea
        if ($pct -gt 0 -and $it.precioOriginalCents) {
            Add-TextLine $buf ("   Antes " + (Format-Cents ($cant * [double]$it.precioOriginalCents)))
        }
    }

    Add-Divider $buf '-'

    $ahorroProd = if ($Data.ahorroProductosCents) { [double]$Data.ahorroProductosCents } else { 0 }
    if ($ahorroProd -gt 0) {
        Add-Row $buf 'Subtotal carta' (Format-Cents ([double]$Data.subtotalOriginalCents))
        Add-Row $buf 'Desc. en productos' ('-' + (Format-Cents $ahorroProd))
    }

    Add-Row $buf 'Subtotal' (Format-Cents ([double]$Data.subtotalCents))

    $descPct = if ($Data.descuentoPct) { [double]$Data.descuentoPct } else { 0 }
    if ($descPct -gt 0) {
        Add-Row $buf "Descuento ($descPct%)" ('-' + (Format-Cents ([double]$Data.descuentoCents)))
    }

    $propina = if ($Data.propinaCents) { [double]$Data.propinaCents } else { 0 }
    if ($propina -gt 0) {
        $etiq = if ($Data.etiquetaPropina) { [string]$Data.etiquetaPropina } else { 'Propina' }
        Add-Row $buf $etiq (Format-Cents $propina)
    }

    $redondeo = if ($Data.redondeoCents) { [double]$Data.redondeoCents } else { 0 }
    if ($redondeo -gt 0) {
        Add-Row $buf 'Redondeo' ('+' + (Format-Cents $redondeo))
    }

    # Total en negrita y doble alto
    Add-Bytes $buf ([byte[]]@(0x1B, 0x45, 0x01, 0x1D, 0x21, 0x01))
    Add-Row $buf 'TOTAL PAGADO' (Format-Cents ([double]$Data.totalCents))
    Add-Bytes $buf ([byte[]]@(0x1D, 0x21, 0x00, 0x1B, 0x45, 0x00))

    Add-Divider $buf '-'

    $folioStr = ([string]$Data.folio) -replace '^#', ''

    Add-Row $buf 'Folio' "#$folioStr"
    Add-Row $buf 'Mesa' "Mesa $mesaNum"
    Add-Row $buf $TXT_ATENDIO ([string]$Data.mesero)
    Add-Row $buf 'Pagado con' ([string]$Data.metodoTitulo)
    Add-Row $buf 'Fecha' ([string]$Data.fecha)

    Add-FooterAndCut $buf "HC $folioStr" 'Este ticket no es un comprobante fiscal.'
    $out = $buf.ToArray()
    $buf.Dispose()
    return ,$out
}

function Build-RevisionTicketBytes {
    param($T)
    $buf = New-EscPosBuffer
    $folioLimpio = ([string]$T.folio) -replace '^#', ''
    $mesaNum = Format-MesaNumero ([string]$T.mesa)

    Add-Header $buf "Copia de $TXT_REVISION ($($T.estado))"
    Add-MesaBanner $buf $mesaNum

    $subtotalCalc = 0.0
    foreach ($l in $T.lineas) {
        $cant = [int]$l.cantidad
        $pu = [double]$l.precioUnitario
        $lineTotal = $cant * $pu
        $subtotalCalc += $lineTotal
        Add-Row $buf "${cant}x $($l.nombre)" (Format-Money $lineTotal)
    }

    $subtotal = if ($null -ne $T.subtotal) { [double]$T.subtotal } else { $subtotalCalc }
    $descuento = if ($T.descuento) { [double]$T.descuento } else { 0.0 }
    $propina = if ($T.propina) { [double]$T.propina } else { 0.0 }
    $total = [double]$T.total
    $montoCorte = if ($null -ne $T.montoCorte) { [double]$T.montoCorte } else { [Math]::Max(0.0, $total - $propina) }
    $redondeo = if ($null -ne $T.redondeo) { [double]$T.redondeo } else { [Math]::Max(0.0, $montoCorte - [Math]::Max(0.0, $subtotal - $descuento)) }

    Add-Divider $buf '-'
    Add-Row $buf 'Subtotal' (Format-Money $subtotal)
    if ($descuento -gt 0) { Add-Row $buf 'Descuento' ('-' + (Format-Money $descuento)) }
    if ($redondeo -gt 0.004) { Add-Row $buf 'Redondeo' ('+' + (Format-Money $redondeo)) }

    Add-Bytes $buf ([byte[]]@(0x1B, 0x45, 0x01, 0x1D, 0x21, 0x01))
    Add-Row $buf 'TOTAL CORTE' (Format-Money $montoCorte)
    Add-Bytes $buf ([byte[]]@(0x1D, 0x21, 0x00, 0x1B, 0x45, 0x00))

    if ($propina -gt 0) {
        Add-Row $buf 'Propina (no corte)' (Format-Money $propina)
        Add-Row $buf 'Total pagado' (Format-Money $total)
    }

    Add-Divider $buf '-'
    Add-Row $buf 'Folio' "#$folioLimpio"
    Add-Row $buf 'Mesa' "Mesa $mesaNum"
    Add-Row $buf $TXT_ATENDIO ([string]$T.mesero)
    Add-Row $buf 'Pagado con' ([string]$T.pago)
    Add-Row $buf 'Fecha' "$($T.fechaCorta) - $($T.hora)"

    Add-FooterAndCut $buf "HC $folioLimpio" "Copia de $TXT_REVISION de corte - No es comprobante fiscal."
    $out = $buf.ToArray()
    $buf.Dispose()
    return ,$out
}

function Build-CorteBytes {
    param($Corte)
    $buf = New-EscPosBuffer
    Add-Header $buf 'COMPROBANTE DE CORTE DE CAJA'

    Add-Row $buf 'Folio de corte' ([string]$Corte.id)
    Add-Row $buf 'Fecha y hora' ([string]$Corte.fecha)
    Add-Row $buf 'Encargado' ([string]$Corte.mesero)
    if ($null -ne $Corte.tickets) {
        Add-Row $buf 'Tickets incluidos' ([string]$Corte.tickets)
    }
    Add-Row $buf 'Impreso el' (Get-Date -Format 'dd/MM/yyyy HH:mm')

    Add-Divider $buf '-'
    Add-Bytes $buf ([byte[]]@(0x1B, 0x45, 0x01, 0x1D, 0x21, 0x01))
    Add-Row $buf 'TOTAL CORTE' (Format-Money ([double]$Corte.total))
    Add-Bytes $buf ([byte[]]@(0x1D, 0x21, 0x00, 0x1B, 0x45, 0x00))
    Add-Divider $buf '-'

    Add-TextLine $buf ''
    Add-TextLine $buf ''
    Add-Bytes $buf ([byte[]]@(0x1B, 0x61, 0x01))
    Add-TextLine $buf '________________________'
    Add-TextLine $buf ([string]$Corte.mesero)
    Add-TextLine $buf 'Encargado del corte'

    Add-FooterAndCut $buf '' "Documento interno de control de caja - $TXT_HOLA_CAFE"
    $out = $buf.ToArray()
    $buf.Dispose()
    return ,$out
}

if ($TestAcentos) {
    Write-Log "Enviando prueba de tablas de acentos a '$PrinterName'..."
    $buf = New-EscPosBuffer
    $casos = @(
        @{ cp = 16; enc = 1252; label = 'cp=16 enc=1252' },
        @{ cp = 2;  enc = 850;  label = 'cp=2  enc=850 ' },
        @{ cp = 19; enc = 858;  label = 'cp=19 enc=858 ' },
        @{ cp = 6;  enc = 1252; label = 'cp=6  enc=1252' },
        @{ cp = 0;  enc = 437;  label = 'cp=0  enc=437 ' }
    )
    $muestra = -join ([char[]]@(
        0x00A1, 0x0043, 0x0041, 0x0046, 0x00C9, 0x0021, 0x0020,
        0x00E1, 0x00E9, 0x00ED, 0x00F3, 0x00FA, 0x0020,
        0x00C1, 0x00C9, 0x00CD, 0x00D3, 0x00DA, 0x0020,
        0x00F1, 0x00D1
    ))
    Add-Bytes $buf ([byte[]]@(0x1B, 0x40, 0x1C, 0x2E, 0x1B, 0x61, 0x00))
    foreach ($c in $casos) {
        $e = [System.Text.Encoding]::GetEncoding($c.enc)
        Add-Bytes $buf ([byte[]]@(0x1B, 0x74, [byte]$c.cp))
        $linea = "$($c.label): $muestra`n"
        Add-Bytes $buf ($e.GetBytes($linea))
    }
    Add-Bytes $buf ([System.Text.Encoding]::ASCII.GetBytes("`n`n`n"))
    if ($CutPaper) { Add-Bytes $buf ([byte[]]@(0x1D, 0x56, 0x42, 0x03)) }
    $bytes = $buf.ToArray()
    $buf.Dispose()
    [RawThermalPrinter]::SendBytes($PrinterName, $bytes, 'HolaCafe-TestAcentos')
    Write-Log "Prueba de acentos enviada. Copia en config.json el cp y enc de la linea que salga bien."
    exit 0
}

if ($Test) {
    Write-Log "Enviando ticket de prueba a '$PrinterName'..."
    $sample = [PSCustomObject]@{
        folio = 'TEST'
        mesa = 'M01'
        mesero = 'Prueba Cocina'
        metodoTitulo = 'Efectivo'
        fecha = (Get-Date -Format 'dd MMM yyyy - HH:mm')
        items = @(
            [PSCustomObject]@{ cantidad = 1; nombre = 'Latte Vainilla'; precioCents = 6500; precioOriginalCents = 6500; descuentoProductoPct = 0 }
            [PSCustomObject]@{ cantidad = 2; nombre = 'Mini Hotcakes (Arma tu combo)'; precioCents = 9500; precioOriginalCents = 9500; descuentoProductoPct = 0 }
        )
        subtotalOriginalCents = 25500
        ahorroProductosCents = 0
        subtotalCents = 25500
        descuentoPct = 0
        descuentoCents = 0
        etiquetaPropina = ''
        propinaCents = 0
        redondeoCents = 0
        totalCents = 25500
    }
    $bytes = Build-ThermalTicketBytes $sample
    [RawThermalPrinter]::SendBytes($PrinterName, $bytes, 'HolaCafe-Test')
    Write-Log "Prueba enviada con exito."
    exit 0
}

$script:JwtToken = $null
$script:ProcessedIds = New-Object 'System.Collections.Generic.HashSet[string]'

function Invoke-Utf8HttpJson {
    param(
        [string]$Uri,
        [string]$Method = 'GET',
        [hashtable]$Headers = @{},
        [string]$JsonBody = $null
    )
    $req = [System.Net.HttpWebRequest]::Create($Uri)
    $req.Method = $Method.ToUpperInvariant()
    $req.Timeout = 15000
    $req.ReadWriteTimeout = 15000
    $req.Accept = 'application/json'
    foreach ($k in $Headers.Keys) {
        $req.Headers[$k] = [string]$Headers[$k]
    }
    if (-not [string]::IsNullOrEmpty($JsonBody)) {
        $req.ContentType = 'application/json; charset=utf-8'
        $bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($JsonBody)
        $req.ContentLength = $bodyBytes.Length
        $reqStream = $req.GetRequestStream()
        try {
            $reqStream.Write($bodyBytes, 0, $bodyBytes.Length)
        } finally {
            $reqStream.Dispose()
        }
    } elseif ($req.Method -eq 'PATCH' -or $req.Method -eq 'POST' -or $req.Method -eq 'PUT') {
        $req.ContentLength = 0
    }

    $resp = $req.GetResponse()
    try {
        $reader = New-Object System.IO.StreamReader($resp.GetResponseStream(), [System.Text.Encoding]::UTF8)
        try {
            $raw = $reader.ReadToEnd()
        } finally {
            $reader.Dispose()
        }
        if ([string]::IsNullOrWhiteSpace($raw)) { return $null }
        return ($raw | ConvertFrom-Json)
    } finally {
        $resp.Dispose()
    }
}

function Invoke-ApiLogin {
    $body = @{
        correo   = [string]$Config.correo
        password = [string]$Config.password
    } | ConvertTo-Json -Compress

    $resp = Invoke-Utf8HttpJson -Uri "$ApiBase/auth/login" -Method 'POST' -JsonBody $body
    if (-not $resp -or -not $resp.token) {
        throw 'La respuesta de /auth/login no incluyo token.'
    }
    $script:JwtToken = [string]$resp.token
    Write-Log "Sesion iniciada correctamente como $($Config.correo)."
}

function Invoke-ApiJson {
    param([string]$Method, [string]$Path)
    if (-not $script:JwtToken) {
        Invoke-ApiLogin
    }

    $headers = @{ Authorization = "Bearer $($script:JwtToken)" }
    try {
        return Invoke-Utf8HttpJson -Uri "$ApiBase$Path" -Method $Method -Headers $headers
    } catch {
        $statusCode = $null
        $webResp = $null
        if ($_.Exception.Response) {
            $webResp = $_.Exception.Response
        } elseif ($_.Exception.InnerException -and $_.Exception.InnerException.Response) {
            $webResp = $_.Exception.InnerException.Response
        }
        if ($webResp) {
            try { $statusCode = [int]$webResp.StatusCode } catch {}
        }
        if ($statusCode -eq 401) {
            Write-Log 'Token expirado (401). Renovando sesion...'
            Invoke-ApiLogin
            $headers = @{ Authorization = "Bearer $($script:JwtToken)" }
            return Invoke-Utf8HttpJson -Uri "$ApiBase$Path" -Method $Method -Headers $headers
        }
        throw
    }
}

Write-Log "Estacion silenciosa iniciada. Impresora: '$PrinterName' | API: $ApiBase"

while ($true) {
    try {
        $pendientes = Invoke-ApiJson -Method 'Get' -Path '/impresion/pendientes'
        if ($pendientes) {
            $lista = @($pendientes)
            foreach ($job in $lista) {
                $jobId = [string]$job.id
                if ([string]::IsNullOrWhiteSpace($jobId) -or $script:ProcessedIds.Contains($jobId)) {
                    continue
                }
                [void]$script:ProcessedIds.Add($jobId)

                try {
                    # Marcar completado primero para evitar reimpresiones duplicadas
                    $null = Invoke-ApiJson -Method 'Patch' -Path ("/impresion/" + [Uri]::EscapeDataString($jobId) + "/completar")

                    $payload = $job.payloadJson | ConvertFrom-Json
                    $tipo = ([string]$job.tipo).ToUpperInvariant()

                    if ($tipo -eq 'THERMAL') {
                        $bytes = Build-ThermalTicketBytes $payload
                    } elseif ($tipo -eq 'REVISION') {
                        $bytes = Build-RevisionTicketBytes $payload
                    } elseif ($tipo -eq 'CORTE') {
                        $bytes = Build-CorteBytes $payload
                    } else {
                        Write-Log "Tipo de trabajo desconocido '$tipo' (id=$jobId). Ignorado."
                        continue
                    }

                    [RawThermalPrinter]::SendBytes($PrinterName, $bytes, "HolaCafe-$($job.folio)")
                    Write-Log "Impreso OK: tipo=$tipo folio=$($job.folio) id=$jobId solicitadoPor=$($job.solicitadoPor)"
                } catch {
                    Write-Log "Error procesando trabajo $jobId`: $($_.Exception.Message)"
                }
            }
            if ($script:ProcessedIds.Count -gt 200) {
                $script:ProcessedIds.Clear()
            }
        }
    } catch {
        Write-Log "Error en ciclo de consulta: $($_.Exception.Message)"
        Start-Sleep -Milliseconds 3000
    }

    Start-Sleep -Milliseconds $PollMs
}
