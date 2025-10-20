import PyInstaller.__main__
import os
import shutil

script_name = 'Backend/app.py'
exe_name = 'Victory-Resume-Parser'
spec_file = f'{exe_name}.spec'

def main():
    print("--- Starting Application Build Process ---")

    pyinstaller_command = [
        '--noconfirm',
        '--clean',
        spec_file
    ]

    try:
        print(f"Running PyInstaller with command: {' '.join(pyinstaller_command)}")
        PyInstaller.__main__.run(pyinstaller_command)
        
        print("\n--- Build Successful! ---")
        print(f"Your application has been created in the '{os.path.join('dist', exe_name)}' folder.")
        print("You can now zip and share that folder with your teammates.")

    except Exception as e:
        print("\n--- AN ERROR OCCURRED DURING THE BUILD ---")
        print(f"Error details: {e}")
        print("Please review the error message above.")

    finally:
        if os.path.exists('build'):
            print("Cleaning up temporary build folder...")
            shutil.rmtree('build')
        if os.path.exists(spec_file):
            pass


if __name__ == '__main__':
    if not shutil.which('tesseract'):
        print("\n--- PREREQUISITE MISSING ---")
        print("Tesseract OCR is not found on your system's PATH.")
        print("Please install Tesseract for your OS before building.")
        print("Download for Windows: https://github.com/UB-Mannheim/tesseract/wiki")
    else:
        main()
