# Requires: Windows 10/11 with winget
# Run as Administrator: right-click PowerShell and "Run as administrator"
# Usage: powershell -ExecutionPolicy Bypass -File .\setup-local-compilers.ps1

function Install-PackageIfMissing {
	param(
		[string]$Id,
		[string]$Name
	)
	Write-Host "Checking $Name..."
	$pkg = winget list --id $Id --accept-source-agreements 2>$null
	if ($LASTEXITCODE -ne 0 -or -not ($pkg -match $Id)) {
		Write-Host "Installing $Name..."
		winget install --id $Id --silent --accept-package-agreements --accept-source-agreements
	} else {
		Write-Host "$Name already installed"
	}
}

Write-Host "=== Installing local compilers and runtimes ==="

# NVM for Windows (manage multiple Node.js versions)
Install-PackageIfMissing -Id "CoreyButler.NVMforWindows" -Name "NVM for Windows"
Write-Host "Use 'nvm install <version>' and 'nvm use <version>' to switch Node.js versions. Examples: nvm install 18.20.4; nvm install 20.16.0; nvm use 20.16.0"

# Node.js LTS (default global)
Install-PackageIfMissing -Id "OpenJS.NodeJS.LTS" -Name "Node.js LTS"

# Python (includes py launcher for version selection) - install multiple versions
Install-PackageIfMissing -Id "Python.Python.3.12" -Name "Python 3.12"
Install-PackageIfMissing -Id "Python.Python.3.11" -Name "Python 3.11"
Install-PackageIfMissing -Id "Python.Python.3.10" -Name "Python 3.10"
Write-Host "Use 'py -3.12', 'py -3.11', 'py -3.10' etc. to select installed Python versions."

# Eclipse Temurin OpenJDK (JDK 17/11/8)
Install-PackageIfMissing -Id "EclipseAdoptium.Temurin.17.JDK" -Name "OpenJDK 17 (Temurin)"
Install-PackageIfMissing -Id "EclipseAdoptium.Temurin.11.JDK" -Name "OpenJDK 11 (Temurin)"
Install-PackageIfMissing -Id "EclipseAdoptium.Temurin.8.JDK" -Name "OpenJDK 8 (Temurin)"
Write-Host "Set JAVA_HOME to the desired JDK (e.g., C:\\Program Files\\Eclipse Adoptium\\jdk-17.*)."

# Visual Studio Build Tools with C++ workload (cl.exe)
Write-Host "Installing Visual Studio Build Tools C++ workload (this may take a while)..."
winget install --id Microsoft.VisualStudio.2022.BuildTools --override "--quiet --wait --norestart --add Microsoft.VisualStudio.Workload.VCTools" --accept-package-agreements --accept-source-agreements

# LLVM (clang/clang++)
Install-PackageIfMissing -Id "LLVM.LLVM" -Name "LLVM/Clang"

# MinGW-w64 (gcc/g++) - via MSYS2 UCRT64 minimal
Install-PackageIfMissing -Id "MSYS2.MSYS2" -Name "MSYS2"
Write-Host "Installing MinGW-w64 toolchain (ucrt64)..."
& "C:\\msys64\\usr\\bin\\bash.exe" -lc "pacman -Sy --noconfirm && pacman -S --noconfirm mingw-w64-ucrt-x86_64-toolchain"

Write-Host "=== Installation complete ==="
Write-Host "If commands are not found, restart your terminal or log out/in to refresh PATH."
