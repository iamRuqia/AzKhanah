# Copy these into Vercel → Project → Settings → Environment Variables (Production).
param(
    [string]$Domain = "azkhana.tick.company",
    [string]$EnvFile = ".env.local"
)

function Get-EnvVar($name) {
    if (-not (Test-Path $EnvFile)) { return "" }
    $line = Get-Content $EnvFile -Encoding UTF8 | Where-Object { $_ -match "^\s*$name\s*=" } | Select-Object -First 1
    if (-not $line) { return "" }
    $v = ($line -split "=", 2)[1].Trim()
    if (($v.StartsWith('"') -and $v.EndsWith('"')) -or ($v.StartsWith("'") -and $v.EndsWith("'"))) {
        $v = $v.Substring(1, $v.Length - 2)
    }
    return $v
}

$d = $Domain.Trim().TrimEnd("/")
if ($d -notmatch "^https?://") { $d = "https://$d" }

$db = Get-EnvVar "DATABASE_URL"
$dbDirect = Get-EnvVar "DATABASE_URL_UNPOOLED"
$email = Get-EnvVar "NEXT_PUBLIC_SUPPORT_EMAIL"
if (-not $email) { $email = "ruqiaenayat398@gmail.com" }

New-Item -ItemType Directory -Force -Path deploy | Out-Null
$out = Join-Path "deploy" "vercel-env.txt"

$lines = @(
    "NODE_ENV=production"
    "NEXT_PUBLIC_SITE_URL=$d"
    "DATABASE_URL=$db"
    "DATABASE_URL_UNPOOLED=$dbDirect"
    "PG_POOL_MAX=2"
    "TRUSTED_PROXY_HOPS=1"
    "DEFAULT_COUNTRY=AF"
    "ALLOWED_COUNTRY_CODES="
    "NEXT_PUBLIC_SUPPORT_EMAIL=$email"
    "# Without R2/S3, image uploads fail on Vercel. Add when ready:"
    "# STORAGE_DRIVER=s3"
    "# S3_ENDPOINT=..."
    "# S3_BUCKET=..."
    "# S3_ACCESS_KEY_ID=..."
    "# S3_SECRET_ACCESS_KEY=..."
    "# S3_PUBLIC_URL=https://..."
    "# S3_REGION=auto"
)

$lines | Set-Content -Path $out -Encoding UTF8
Write-Host "Wrote $out (paste keys into Vercel dashboard; lines starting with # are comments)"