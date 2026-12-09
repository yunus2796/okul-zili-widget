; Okul Zili Widget — Inno Setup Kurulum Betiği
; Önce PyInstaller ile derleyin: python -m PyInstaller --noconfirm OkulZiliWidget.spec
; Sonra bu dosyayı Inno Setup Compiler (ISCC) ile derleyin.

#define MyAppName "Okul Zili Widget"
#define MyAppVersion "1.1.0"
#define MyAppPublisher "yunus2796"
#define MyAppURL "https://github.com/yunus2796/okul-zili-widget"
#define MyAppExeName "OkulZiliWidget.exe"

[Setup]
AppId={{8F4C2E19-6A3D-4B7E-9C12-5D8A0E3F7B21}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}/releases
DefaultDirName={autopf}\OkulZiliWidget
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
; Yönetici izni istemeden kullanıcı klasörüne kurar (program.json ve settings.json sorunsuz yazılır)
PrivilegesRequired=lowest
CloseApplications=yes
AppMutex=OkulZiliWidget_SingleInstance_Mutex
OutputDir=installer_output
OutputBaseFilename=OkulZiliWidget-Setup-{#MyAppVersion}
SetupIconFile=icon.ico
UninstallDisplayIcon={app}\{#MyAppExeName}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "turkish"; MessagesFile: "compiler:Languages\Turkish.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"
Name: "startupicon"; Description: "Windows açılışında otomatik başlat"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "dist\OkulZiliWidget\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\{#MyAppName} Kaldır"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon
Name: "{userstartup}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: startupicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent
