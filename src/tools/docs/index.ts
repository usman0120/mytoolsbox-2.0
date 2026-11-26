// Docs Space manifests (metadata only).
import MergePdf from "./merge-pdf/manifest";
import SplitPdf from "./split-pdf/manifest";
import CompressPdf from "./compress-pdf/manifest";
import PdfToJpg from "./pdf-to-jpg/manifest";
import JpgToPdf from "./jpg-to-pdf/manifest";
import PdfToWord from "./pdf-to-word/manifest";
import PdfToPowerpoint from "./pdf-to-powerpoint/manifest";
import WordToPdf from "./word-to-pdf/manifest";
import PowerpointToPdf from "./powerpoint-to-pdf/manifest";
import TextToPdf from "./text-to-pdf/manifest";
import CsvToExcel from "./csv-to-excel/manifest";
import RotatePdf from "./rotate-pdf/manifest";
import SignPdf from "./sign-pdf/manifest";
import EditPdf from "./edit-pdf/manifest";
import WatermarkPdf from "./watermark-pdf/manifest";
import PdfToText from "./pdf-to-text/manifest";
import ComparePdf from "./compare-pdf/manifest";

export const DOCS_TOOLS = [
  MergePdf,
  SplitPdf,
  CompressPdf,
  PdfToJpg,
  JpgToPdf,
  PdfToWord,
  PdfToPowerpoint,
  WordToPdf,
  PowerpointToPdf,
  TextToPdf,
  CsvToExcel,
  RotatePdf,
  SignPdf,
  EditPdf,
  WatermarkPdf,
  PdfToText,
  ComparePdf,
];
