import { WebView } from 'react-native-webview';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, ActivityIndicator, View, Alert } from 'react-native';
import { useEffect, useState } from 'react';

export default function FallbackWebViewerPage() {
    const { uri } = useLocalSearchParams<{ uri: string }>();
    const router = useRouter();
    const [canRender, setCanRender] = useState(false);

    useEffect(() => {
        if (!uri) {
            Alert.alert('Missing File', 'No document to preview');
            router.back();
        } else {
            setCanRender(true);
        }
    }, [uri]);

    return (
        <SafeAreaView style={{ flex: 1 }}>
            {canRender ? (
                <WebView
                    originWhitelist={['*']}
                    source={{ uri: decodeURIComponent(uri) }}
                    startInLoadingState
                    renderLoading={() => (
                        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                            <ActivityIndicator size="large" />
                        </View>
                    )}
                    onError={(syntheticEvent) => {
                        const { nativeEvent } = syntheticEvent;
                        console.error('WebView error:', nativeEvent);
                        Alert.alert('Failed to Load', nativeEvent.description);
                        router.back();
                    }}
                />
            ) : null}
        </SafeAreaView>
    );
}
