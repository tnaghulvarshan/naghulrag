from pathlib import Path
import os
import shutil

import pandas as pd
from pypdf import PdfReader
from docx import Document
 
from striprtf.striprtf import rtf_to_text
from PIL import Image

import pytesseract

# Auto-detect Tesseract OCR binary path on Windows if not in PATH
if not shutil.which("tesseract"):
    for _tess_path in [
        os.path.expandvars(r"%LOCALAPPDATA%\Programs\Tesseract-OCR\tesseract.exe"),
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    ]:
        if os.path.exists(_tess_path):
            pytesseract.pytesseract.tesseract_cmd = _tess_path
            break



class DocumentLoader:

    # ==================================================
    # MAIN LOAD FUNCTION
    # ==================================================

    def load(self, file_path):

        file_path = Path(file_path)

        if not file_path.exists():

            raise FileNotFoundError(
                f"File not found: {file_path}"
            )

        extension = file_path.suffix.lower()

        print(
            f"Detected file type: {extension}"
        )


        # ==================================================
        # PDF
        # ==================================================

        if extension == ".pdf":

            return self.load_pdf(
                file_path
            )


        # ==================================================
        # DOCX
        # ==================================================

        elif extension == ".docx":

            return self.load_docx(
                file_path
            )


        # ==================================================
        # TXT
        # ==================================================

        elif extension == ".txt":

            return self.load_txt(
                file_path
            )


        # ==================================================
        # RTF
        # ==================================================

        elif extension == ".rtf":

            return self.load_rtf(
                file_path
            )


        # ==================================================
        # CSV
        # ==================================================

        elif extension == ".csv":

            return self.load_csv(
                file_path
            )


        # ==================================================
        # EXCEL
        # ==================================================

        elif extension in [".xlsx", ".xls"]:

            return self.load_excel(
                file_path
            )


        # ==================================================
        # IMAGES
        # ==================================================

        elif extension in [
            ".png",
            ".jpg",
            ".jpeg",
            ".webp",
            ".bmp",
            ".tiff",
            ".tif"
        ]:

            return self.load_image(
                file_path
            )


        # ==================================================
        # UNSUPPORTED
        # ==================================================

        else:

            raise ValueError(

                f"Unsupported file type: "
                f"{extension}\n\n"

                "Supported formats:\n"

                "PDF: .pdf\n"
                "Word: .docx\n"
                "Text: .txt\n"
                "RTF: .rtf\n"
                "CSV: .csv\n"
                "Excel: .xlsx, .xls\n"
                "Images: .png, .jpg, .jpeg, "
                ".webp, .bmp, .tiff"

            )


    # ==================================================
    # PDF
    # ==================================================

    def load_pdf(self, file_path):

        print(
            "Reading PDF..."
        )

        reader = PdfReader(
            str(file_path)
        )

        pages = []

        for page_number, page in enumerate(
            reader.pages
        ):

            text = page.extract_text()

            if text:

                pages.append(

                    f"[Page {page_number + 1}]\n"
                    f"{text}"

                )

        return "\n\n".join(
            pages
        )


    # ==================================================
    # DOCX
    # ==================================================

    def load_docx(self, file_path):

        print(
            "Reading DOCX..."
        )

        document = Document(
            str(file_path)
        )

        content = []


        # ----------------------------------------------
        # Paragraphs
        # ----------------------------------------------

        for paragraph in document.paragraphs:

            text = paragraph.text.strip()

            if text:

                content.append(
                    text
                )


        # ----------------------------------------------
        # Tables
        # ----------------------------------------------

        for table_number, table in enumerate(
            document.tables
        ):

            content.append(
                f"\n[Table {table_number + 1}]"
            )

            for row in table.rows:

                row_data = []

                for cell in row.cells:

                    row_data.append(
                        cell.text.strip()
                    )

                content.append(
                    " | ".join(row_data)
                )


        return "\n".join(
            content
        )


    # ==================================================
    # TXT
    # ==================================================

    def load_txt(self, file_path):

        print(
            "Reading TXT..."
        )

        with open(
            file_path,
            "r",
            encoding="utf-8",
            errors="ignore"
        ) as file:

            return file.read()


    # ==================================================
    # RTF
    # ==================================================

    def load_rtf(self, file_path):

        print(
            "Reading RTF..."
        )

        with open(
            file_path,
            "r",
            encoding="utf-8",
            errors="ignore"
        ) as file:

            rtf_content = file.read()


        text = rtf_to_text(
            rtf_content
        )

        return text


    # ==================================================
    # CSV
    # ==================================================

    def load_csv(self, file_path):

        print(
            "Reading CSV..."
        )

        dataframe = pd.read_csv(
            file_path
        )


        return self.dataframe_to_text(
            dataframe,
            "CSV"
        )


    # ==================================================
    # EXCEL
    # ==================================================

    def load_excel(self, file_path):

        print(
            "Reading Excel..."
        )

        excel_file = pd.ExcelFile(
            file_path
        )

        content = []


        for sheet_name in excel_file.sheet_names:

            print(
                f"Reading sheet: {sheet_name}"
            )

            dataframe = pd.read_excel(

                file_path,

                sheet_name=sheet_name

            )


            content.append(

                f"\n"
                f"==============================\n"
                f"Sheet: {sheet_name}\n"
                f"==============================\n"

            )


            content.append(

                self.dataframe_to_text(

                    dataframe,

                    f"Sheet: {sheet_name}"

                )

            )


        return "\n".join(
            content
        )


    # ==================================================
    # DATAFRAME → TEXT
    # ==================================================

    def dataframe_to_text(
        self,
        dataframe,
        source_name
    ):

        content = []

        content.append(
            f"[{source_name}]"
        )


        # Remove completely empty rows

        dataframe = dataframe.dropna(
            how="all"
        )


        # Remove completely empty columns

        dataframe = dataframe.dropna(
            axis=1,
            how="all"
        )


        # Convert every row to readable text

        for index, row in dataframe.iterrows():

            row_data = []

            for column in dataframe.columns:

                value = row[column]

                if pd.isna(value):

                    value = ""

                row_data.append(

                    f"{column}: {value}"

                )


            content.append(

                " | ".join(row_data)

            )


        return "\n".join(
            content
        )


    # ==================================================
    # IMAGE / OCR
    # ==================================================

    def load_image(self, file_path):

        print(
            "Reading image..."
        )

        print(
            "Running OCR..."
        )


        try:

            image = Image.open(
                file_path
            )


            # OCR

            text = pytesseract.image_to_string(
                image
            )


        except Exception as e:

            raise RuntimeError(

                f"Failed to process image: "
                f"{e}"

            )


        if not text.strip():

            raise ValueError(

                "No readable text was found "
                "in the image."

            )


        return (

            f"[Image: {file_path.name}]\n\n"
            f"{text}"

        )