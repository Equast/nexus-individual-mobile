import * as FileSystem from 'expo-file-system';

/**
 * Downloads a PDF and validates it by checking:
 * - HTTP status
 * - File size (>= 1KB)
 * - Magic PDF headers ("%PDF" or "JVBER")
 * It also removes query params from local path if passed incorrectly.
 *
 * @param fileUrl The public S3 or remote URL of the PDF
 * @param localPath The destination path in FileSystem
 * @param minSizeBytes Minimum valid size (default 1KB)
 * @param log Optional. Whether to show logs (default: true)
 * @returns true if the file is valid and saved, false otherwise
 */
export const downloadAndValidatePDF = async (
    fileUrl: string,
    localPath: string,
    minSizeBytes: number = 1024,
    log: boolean = true
): Promise<boolean> => {
    try {
        // ✅ Fully sanitize local path BEFORE writing the file
        const cleanPath = localPath.split('?')[0];

        const result = await FileSystem.downloadAsync(fileUrl, cleanPath);
        if (result.status !== 200) {
            if (log) console.warn(`❌ Download failed with status ${result.status}`);
            return false;
        }

        const info = await FileSystem.getInfoAsync(cleanPath);
        if (!info.exists || info.size < minSizeBytes) {
            if (log) console.warn('⚠️ File too small or missing');
            return false;
        }

        let base64 = await FileSystem.readAsStringAsync(cleanPath, {
            encoding: FileSystem.EncodingType.Base64,
        });

        base64 = base64.replace(/(\r\n|\n|\r)/gm, '');

        const base64Preview = base64.slice(0, 100);
        const isXML = base64Preview.includes('PGh0bWw') || base64Preview.includes('PD94');

        if (isXML) {
            if (log) console.warn('❌ File is XML/HTML, not a PDF (likely S3 error page)');
            await FileSystem.deleteAsync(cleanPath, { idempotent: true });
            return false;
        }

        const isValid =
            base64.slice(0, 20).includes('JVBER') || base64.slice(0, 20).includes('%PDF');

        if (!isValid) {
            await FileSystem.deleteAsync(cleanPath, { idempotent: true });
            if (log) console.warn('❌ Invalid PDF structure — deleted file');
            return false;
        }

        return true;
    } catch (e) {
        if (log) console.error('❌ PDF download/validation error:', e);
        return false;
    }
};
