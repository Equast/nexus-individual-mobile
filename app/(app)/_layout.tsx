// /app/(app)/_layout.tsx
import { Stack } from 'expo-router';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

export default function AppLayout() {
    return (
        <View style={{ flex: 1, backgroundColor: '#04090e' }}>
            <StatusBar style="light" backgroundColor="#04090e" translucent={false} />
            <Stack
                screenOptions={{
                    headerShown: false,
                    animation: 'slide_from_right',
                    gestureEnabled: true,
                }}
            />
        </View>
    );
}


// import { Stack } from 'expo-router';
//
// export default function AuthLayout() {
//     return (
//         <Stack
//             screenOptions={{
//                 headerShown: false,
//                 animation: 'slide_from_right',
//                 gestureEnabled: true,
//             }}
//         />
//     );
// }
