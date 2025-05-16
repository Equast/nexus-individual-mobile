// /app/(app)/UploadDocViewerPage.tsx
import React, { useEffect, useState } from 'react';
import {
    SafeAreaView,
    View,
    Text,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    Image,
    Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system';
import AppCustomHeader from '@/app/custom_components/AppCustomHeader';


export default function UploadDocViewerPage() {
    const router = useRouter();
    const { uri, name } = useLocalSearchParams<{ uri: string; name: string }>();

    const [pdfBase64, setPdfBase64] = useState<string | null>(null);
    const [pageNumber, setPageNumber] = useState<number>(1);
    const [totalPages, setTotalPages] = useState<number>(0);
    const [loading, setLoading] = useState<boolean>(true);


    useEffect(() => {
        let isMounted = true;

        const loadPDF = async () => {
            if (!uri) {
                Alert.alert('No document found', 'Please upload a document first.');
                router.back();
                return;
            }

            try {
                const decodedUri = decodeURIComponent(uri);
                const base64 = await FileSystem.readAsStringAsync(decodedUri, {
                    encoding: FileSystem.EncodingType.Base64,
                });

                if (isMounted) {
                    setPdfBase64(base64);
                }
            } catch (e) {
                console.error('Failed to read PDF:', e);
                if (isMounted) {
                    Alert.alert('Error', 'Unable to read the document.');
                    router.back();
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        loadPDF();

        return () => {
            isMounted = false;
        };
    }, [uri]);

    const injectedJS = pdfBase64
        ? `
    const pdfData = atob("${pdfBase64}");
    const loadingTask = pdfjsLib.getDocument({ data: pdfData });
    loadingTask.promise.then(function(pdf) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ totalPages: pdf.numPages }));

      pdf.getPage(${pageNumber}).then(function(page) {
        const containerHeight = window.innerHeight - 48;
        const containerWidth = window.innerWidth - 32;

        const dpr = window.devicePixelRatio || 1;

        const unscaledViewport = page.getViewport({ scale: 1 });
        const scale = Math.min(
          containerWidth / unscaledViewport.width,
          containerHeight / unscaledViewport.height
        ) * dpr;

        const viewport = page.getViewport({ scale });

        const canvas = document.getElementById('pdf-canvas');
        const context = canvas.getContext('2d');

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        canvas.style.width = (viewport.width / dpr) + 'px';
        canvas.style.height = (viewport.height / dpr) + 'px';

        const renderContext = {
          canvasContext: context,
          viewport: viewport
        };

        page.render(renderContext);
      });
    }).catch(function (error) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ error: error.message }));
    });
    true;
  `
        : '';

    const htmlContent = `
<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.10.377/pdf.min.js"></script>
    <style>
      html, body {
        margin: 0;
        padding: 0;
        overflow: hidden;
        background-color: #fff;
        height: 100%;
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      #pdf-wrapper {
        padding: 16px;
        width: 100%;
        height: 100%;
        box-sizing: border-box;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      canvas {
        display: block;
        border-radius: 12px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.1);
      }
    </style>
  </head>
  <body>
    <div id="pdf-wrapper">
      <canvas id="pdf-canvas"></canvas>
    </div>
  </body>
</html>
`;

    const handleWebViewMessage = (event: any) => {
        try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.totalPages) {
                setTotalPages(data.totalPages);
            } else if (data.error) {
                Alert.alert('Viewer Error', data.error);
            }
        } catch (err) {
            console.error('Error parsing WebView message:', err);
        }
    };

    const goToPrevPage = () => {
        if (pageNumber > 1) {
            setPageNumber((prev) => prev - 1);
        }
    };

    const goToNextPage = () => {
        if (totalPages === 0 || pageNumber < totalPages) {
            setPageNumber((prev) => prev + 1);
        }
    };

    return (
        <SafeAreaView className="flex-1">
            <AppCustomHeader
                title="Document Viewer"
                subtitle={name ?? 'Untitled Document'}
            />

            <View className="flex-1 bg-white">
                {loading ? (
                    <View className="flex-1 justify-center items-center">
                        <ActivityIndicator size="large" color="#000" />
                        <Text className="mt-4 text-gray-500">Loading PDF...</Text>
                    </View>
                ) : (
                    pdfBase64 && (
                        <WebView
                            originWhitelist={['*']}
                            source={{ html: htmlContent }}
                            injectedJavaScript={injectedJS}
                            onMessage={handleWebViewMessage}
                            style={{ flex: 1 }}
                            key={pageNumber}
                            javaScriptEnabled={true}
                            domStorageEnabled={true}
                            startInLoadingState={true}
                        />
                    )
                )}
            </View>

            <View className="flex-row justify-between items-center px-6 py-3 bg-white">
                <TouchableOpacity
                    disabled={pageNumber === 1}
                    onPress={goToPrevPage}
                    style={{
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                        borderRadius: 8,
                        backgroundColor: pageNumber === 1 ? '#e5e7eb' : '#000000',
                    }}
                >
                    <Image
                        source={require('../../assets/images/doc_view_left_arrow.png')}
                        className="w-8 h-8"
                        resizeMode="contain"
                    />
                </TouchableOpacity>

                <Text className="text-gray-800 font-semibold">
                    Page {pageNumber} {totalPages ? `of ${totalPages}` : ''}
                </Text>

                <TouchableOpacity
                    disabled={pageNumber === totalPages}
                    onPress={goToNextPage}
                    style={{
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                        borderRadius: 8,
                        backgroundColor:
                            totalPages && pageNumber === totalPages ? '#d1d5db' : '#000000',
                    }}
                >
                    <Image
                        source={require('../../assets/images/doc_view_right_arrow.png')}
                        className="w-8 h-8"
                        resizeMode="contain"
                    />
                </TouchableOpacity>
            </View>

            <View className="px-6 pb-6 pt-2 bg-white">
                <TouchableOpacity
                    style={{
                        backgroundColor: '#2563eb',
                        paddingVertical: 16,
                        borderRadius: 16,
                    }}
                    onPress={() => {
                        router.push({
                            pathname: '/UploadDocDetailsPage',
                            params: { uri, name },
                        });
                    }}

                >
                    <Text className="text-center text-white font-bold text-lg">
                        Confirm
                    </Text>
                </TouchableOpacity>
            </View>

        </SafeAreaView>
    );
}

