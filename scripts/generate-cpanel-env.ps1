# Writes deploy/tick-cpanel.env for pasting into cPanel → Setup Node.js App → Environment Variables.
# Secrets stay on your machine (deploy/*.env is gitignored).

param(
    [Parameter(Mandatory = $true)]
    [string]$Domain,  # e.g. azkhana.af or shop.tick.company (no trailing slash)

    [Parameter(Mandatory = $true)]
    [string]$CpanelUser,  # cPanel username shown at top of panel, e.g. tickco

    [string]$EnvFile = ".env.local"
)

$ErrorActionPreference = "Stop"
if (-not (Test-Path $EnvFile)) { throw "Missing $EnvFile" }

function Get-EnvVar($name) {
    $line = Get-Content $EnvFile -Encoding UTF8 | Where-Object { $_ -match "^\s*$name\s*=" } | Select-Object -First 1
    if (-not $line) { return "" }
    $v = ($line -split "=", 2)[1].Trim()
    if (($v.StartsWith('"') -and $v.EndsWith('"')) -or ($v.StartsWith("'") -and $v.EndsWith("'"))) {
        $v = $v.Substring(1, $v.Length - 2)
    }
    return $v
}

$domain = $Domain.Trim().TrimEnd("/")
if ($domain -notmatch "^https?://") { $domain = "https://$domain" }

$db = Get-EnvVar "DATABASE_URL"
$dbDirect = Get-EnvVar "DATABASE_URL_UNPOOLED"
$email = Get-EnvVar "NEXT_PUBLIC_SUPPORT_EMAIL"
if (-not $email) { $email = "ruqiaenayat398@gmail.com" }

$uploadPath = "/home/$CpanelUser/az-khana-storage/uploads"
New-Item -ItemType Directory -Force -Path deploy | Out-Null
$out = Join-Path "deploy" "tick-cpanel.env"

@(
    "NODE_ENV=production"
    "NEXT_PUBLIC_SITE_URL=$domain"
    "DATABASE_URL=$db"
    "DATABASE_URL_UNPOOLED=$dbDirect"
    "PG_POOL_MAX=3"
    "STORAGE_DRIVER=local"
    "LOCAL_STORAGE_PATH=$uploadPath"
    "TRUSTED_PROXY_HOPS=1"
    "DEFAULT_COUNTRY=AF"
    "ALLOWED_COUNTRY_CODES="
    "NEXT_PUBLIC_SUPPORT_EMAIL=$email"
) | Set-Content -Path $out -Encoding UTF8

Write-Host "Wrote $out"
Write-Host "Open it and paste each line into cPanel Node.js environment variables (or use their bulk import if available)."