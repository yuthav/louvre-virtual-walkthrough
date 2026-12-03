# Production deploy helper.
# Requires three environment variables in this shell:
#   VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID
$ErrorActionPreference = 'Stop'

foreach ($name in @('VERCEL_TOKEN', 'VERCEL_ORG_ID', 'VERCEL_PROJECT_ID')) {
  if (-not (Get-Item "Env:$name" -ErrorAction SilentlyContinue)) {
    throw "Missing $name. Set it before running this script."
  }
}

Write-Host 'Running contract tests...'
npm test
if ($LASTEXITCODE -ne 0) { throw 'Tests failed; deployment stopped.' }

Write-Host 'Checking syntax...'
npm run check
if ($LASTEXITCODE -ne 0) { throw 'Syntax check failed; deployment stopped.' }

Write-Host 'Pulling Vercel production configuration...'
npx --yes vercel@latest pull --yes --environment=production
if ($LASTEXITCODE -ne 0) { throw 'Vercel pull failed.' }

Write-Host 'Building...'
npx --yes vercel@latest build --prod
if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }

Write-Host 'Deploying to production...'
npx --yes vercel@latest deploy --prebuilt --prod
if ($LASTEXITCODE -eq 0) { Write-Host 'Deployment complete.' }
