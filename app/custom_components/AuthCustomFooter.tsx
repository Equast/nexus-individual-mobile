// /app/custom_components/AuthCustomFooter.tsx
import { View, Text } from 'react-native';

export default function AuthCustomFooter() {
    return (
        <View className="w-full items-center justify-center pb-6">
            <Text className="text-xs text-gray-400 mt-8 text-center">
                ©2025 Edenx. All Rights Reserved
            </Text>
        </View>
    );
}
