# Create desktop shortcut for SureManager
$WshShell = New-Object -comObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("$env:USERPROFILE\Desktop\SureManager.lnk")
$Shortcut.TargetPath = "D:\DeepBlue\AIProjects\SureManager\start-hidden.vbs"
$Shortcut.WorkingDirectory = "D:\DeepBlue\AIProjects\SureManager"
$Shortcut.Description = "SureManager - 项目管理系统"
$Shortcut.Save()

Write-Host "Desktop shortcut created!" -ForegroundColor Green