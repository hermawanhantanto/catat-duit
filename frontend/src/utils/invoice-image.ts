import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { type ChatImageMediaType } from "@/api/chat.api";

export type InvoiceImageSource = "camera" | "library";

export interface PreparedInvoiceImage {
  readonly previewUri: string;
  readonly base64: string;
  readonly mediaType: ChatImageMediaType;
  readonly sizeKb: number;
}

export interface ParsedInvoiceMessage {
  readonly hasInvoice: boolean;
  readonly caption: string;
}

const INVOICE_PREFIX = "[Invoice]";
const PRIMARY_MAX_WIDTH = 1280;
const PRIMARY_MAX_HEIGHT = 2048;
const PRIMARY_COMPRESS_QUALITY = 0.72;
const FALLBACK_MAX_WIDTH = 1024;
const FALLBACK_MAX_HEIGHT = 1600;
const FALLBACK_COMPRESS_QUALITY = 0.55;
const MAX_BASE64_LENGTH = 5_200_000;

function StripBase64DataUrlPrefix(rawBase64: string): string {
  const commaIndex = rawBase64.indexOf(",");
  if (rawBase64.startsWith("data:") && commaIndex !== -1) {
    return rawBase64.slice(commaIndex + 1).replace(/\s+/g, "");
  }

  return rawBase64.replace(/\s+/g, "");
}

function EstimateBase64Kilobytes(base64: string): number {
  const estimatedBytes = Math.floor((base64.length * 3) / 4);
  return Math.max(1, Math.round(estimatedBytes / 1024));
}

async function RenderCompressedJpeg(
  sourceUri: string,
  maxWidth: number,
  maxHeight: number,
  compressQuality: number,
): Promise<{ readonly previewUri: string; readonly base64: string }> {
  const context = ImageManipulator.manipulate(sourceUri, {
    maxWidth,
    maxHeight,
  });

  try {
    const renderedImage = await context.renderAsync();
    try {
      const saved = await renderedImage.saveAsync({
        format: SaveFormat.JPEG,
        compress: compressQuality,
        base64: true,
      });

      if (!saved.base64) {
        throw new Error("Unable to encode invoice image.");
      }

      return {
        previewUri: saved.uri,
        base64: StripBase64DataUrlPrefix(saved.base64),
      };
    } finally {
      renderedImage.release();
    }
  } finally {
    context.release();
  }
}

async function PrepareInvoiceFromUri(sourceUri: string): Promise<PreparedInvoiceImage> {
  let encoded = await RenderCompressedJpeg(
    sourceUri,
    PRIMARY_MAX_WIDTH,
    PRIMARY_MAX_HEIGHT,
    PRIMARY_COMPRESS_QUALITY,
  );

  if (encoded.base64.length > MAX_BASE64_LENGTH) {
    encoded = await RenderCompressedJpeg(
      sourceUri,
      FALLBACK_MAX_WIDTH,
      FALLBACK_MAX_HEIGHT,
      FALLBACK_COMPRESS_QUALITY,
    );
  }

  if (encoded.base64.length > MAX_BASE64_LENGTH) {
    throw new Error("Image is still too large after compression. Try a closer photo.");
  }

  return {
    previewUri: encoded.previewUri,
    base64: encoded.base64,
    mediaType: "image/jpeg",
    sizeKb: EstimateBase64Kilobytes(encoded.base64),
  };
}

export async function PickInvoiceImage(
  source: InvoiceImageSource,
): Promise<PreparedInvoiceImage | null> {
  if (source === "camera") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new Error("Camera permission is needed to snap a receipt.");
    }

    const captureResult = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.9,
    });

    if (captureResult.canceled || captureResult.assets.length === 0) {
      return null;
    }

    const firstAsset = captureResult.assets[0];
    if (!firstAsset) {
      return null;
    }

    return PrepareInvoiceFromUri(firstAsset.uri);
  }

  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error("Photo library permission is needed to pick an invoice.");
  }

  const libraryResult = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 0.9,
  });

  if (libraryResult.canceled || libraryResult.assets.length === 0) {
    return null;
  }

  const firstAsset = libraryResult.assets[0];
  if (!firstAsset) {
    return null;
  }

  return PrepareInvoiceFromUri(firstAsset.uri);
}

export function ParseInvoiceMessageContent(content: string): ParsedInvoiceMessage {
  if (content === INVOICE_PREFIX) {
    return {
      hasInvoice: true,
      caption: "",
    };
  }

  if (content.startsWith(`${INVOICE_PREFIX} `)) {
    return {
      hasInvoice: true,
      caption: content.slice(INVOICE_PREFIX.length + 1).trim(),
    };
  }

  return {
    hasInvoice: false,
    caption: content,
  };
}
