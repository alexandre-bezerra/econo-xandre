Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
pyw = baseDir & "\.venv\Scripts\pythonw.exe"
If Not fso.FileExists(pyw) Then
    pyw = baseDir & "\.venv\Scripts\python.exe"
End If
args = ""
If WScript.Arguments.Count > 0 Then
    args = " " & WScript.Arguments(0)
End If
sh.Run """" & pyw & """ """ & baseDir & "\launcher.py""" & args, 0, False
