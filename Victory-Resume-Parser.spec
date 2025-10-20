# -*- mode: python ; coding: utf-8 -*-

# This is the configuration file for PyInstaller, which builds your .exe

a = Analysis(
    ['Backend/app.py'], # This points to your main Python script
    pathex=[],
    binaries=[],
    datas=[
        ('Frontend', 'Frontend'), # This line is crucial: it bundles your entire Frontend folder
    ],
    hiddenimports=['spacy.strings', 'spacy.morphology', 'spacy.pipeline', 'sqlalchemy.sql.default_comparator'], # Helps PyInstaller find tricky components
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=None,
    noarchive=False,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='Victory-Resume-Parser',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False, # Set to True to see output/errors, set to False for final release
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='Victory-Resume-Parser',
)

