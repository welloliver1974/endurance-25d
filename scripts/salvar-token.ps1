# salvar-token.ps1 — grava o token do GitHub no notebook, com leitura oculta.
#
# Rode NO NOTEBOOK. O token nao aparece na tela, nao vai para o historico do
# PowerShell e nao passa por mim.
#
#   powershell -ExecutionPolicy Bypass -File salvar-token.ps1
#
# Ele escreve em %USERPROFILE%\.git-credentials (600 equivalente no Windows: ACL
# so do usuario) e cria backup do arquivo anterior.

$ErrorActionPreference = 'Stop'

Write-Host ""
Write-Host "Cole o token novo do GitHub e aperte Enter." -ForegroundColor Cyan
Write-Host "(nada aparece na tela enquanto voce cola - isso e normal)" -ForegroundColor DarkGray
Write-Host ""

$secure = Read-Host -AsSecureString "token"
$bstr   = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
    $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}

if ([string]::IsNullOrWhiteSpace($token)) {
    Write-Host "ERRO: nada foi digitado." -ForegroundColor Red
    exit 1
}

if ($token -notmatch '^(ghp_|github_pat_)') {
    Write-Host "AVISO: nao parece token do GitHub (esperado ghp_... ou github_pat_...)." -ForegroundColor Yellow
}

# --- confere o escopo na API ------------------------------------------------
Write-Host ""
Write-Host "Conferindo o escopo..." -ForegroundColor Cyan
try {
    $resp = Invoke-WebRequest -Uri 'https://api.github.com/user' `
        -Headers @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json' } `
        -UseBasicParsing -ErrorAction Stop
} catch {
    Write-Host "ERRO: o GitHub recusou o token ($($_.Exception.Message))." -ForegroundColor Red
    exit 1
}

$scopes = $resp.Headers['x-oauth-scopes']
if ($scopes -and ($scopes -notmatch 'workflow')) {
    Write-Host "ERRO: o token nao tem o escopo 'workflow'." -ForegroundColor Red
    Write-Host "      Escopos atuais: $scopes" -ForegroundColor Red
    Write-Host ""
    Write-Host "      Crie outro em https://github.com/settings/tokens/new" -ForegroundColor Yellow
    Write-Host "      marcando 'repo' e 'workflow'." -ForegroundColor Yellow
    exit 1
}
if ($scopes) {
    Write-Host "OK: escopo 'workflow' presente." -ForegroundColor Green
} else {
    Write-Host "AVISO: sem lista de escopos (talvez fine-grained). O push e o teste real." -ForegroundColor Yellow
}

# --- atualiza .git-credentials ---------------------------------------------
$credFile = Join-Path $env:USERPROFILE '.git-credentials'
if (Test-Path $credFile) {
    Copy-Item $credFile "$credFile.bak-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
    $kept = Get-Content $credFile | Where-Object { $_ -notmatch '@github\.com' }
} else {
    $kept = @()
}

$line = "https://welloliver1974:$token@github.com"
($kept + $line) | Set-Content $credFile -Encoding ASCII
Write-Host "Credencial salva em $credFile." -ForegroundColor Green

# --- push -------------------------------------------------------------------
Write-Host ""
Write-Host "Fazendo o push do workflow..." -ForegroundColor Cyan
Set-Location 'E:\Apps\enduro\enduro-25d-hd'
git push origin feature/v2-dynamic-lighting

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "PUSH OK." -ForegroundColor Green
    Write-Host "Execucoes: https://github.com/welloliver1974/endurance-25d/actions"
} else {
    Write-Host ""
    Write-Host "ERRO: push falhou (codigo $LASTEXITCODE)." -ForegroundColor Red
    exit 1
}
