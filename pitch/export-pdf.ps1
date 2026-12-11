# Exports pitch\SukiPass-pitch.pptx to pitch\SukiPass-pitch.pdf with PowerPoint, which embeds the
# fonts, so the PDF shows Fredoka and Quicksand on any computer. Run it with `npm run pitch:pdf`.
# Needs PowerPoint, and the fonts in pitch\fonts installed on this PC.
$ErrorActionPreference = "Stop"
$deck = Join-Path $PSScriptRoot "SukiPass-pitch.pptx"
$pdf = Join-Path $PSScriptRoot "SukiPass-pitch.pdf"

$app = New-Object -ComObject PowerPoint.Application
try {
  # ReadOnly, not Untitled, and no window.
  $pres = $app.Presentations.Open($deck, -1, 0, 0)
  $pres.SaveAs($pdf, 32) # ppSaveAsPDF
  $pres.Close()
  Write-Output "Wrote $pdf"
} finally {
  $app.Quit()
  [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($app)
}
