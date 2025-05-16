import { Text, View } from 'react-native';
import CustomBackground from './CustomBackground';

type AuthCustomHeaderProps = {
    title: string;
    subtitle?: string;
    borderTopLeftRadius?: number;
    borderTopRightRadius?: number;
    borderBottomLeftRadius?: number;
    borderBottomRightRadius?: number;
};

export default function AuthCustomHeader({
                                             title,
                                             subtitle,
                                         }: AuthCustomHeaderProps) {
    return (
        <CustomBackground
            containerHeight={300}
        >
            <View className="absolute bottom-0 w-full px-5 pb-[8%]">
                <Text className="text-6xl font-bold text-white leading-tight max-w-full">
                    {title}
                </Text>
                {subtitle && (
                    <Text className="text-base font-light text-gray-300 mt-2 leading-snug max-w-full">
                        {subtitle}
                    </Text>
                )}
            </View>
        </CustomBackground>
    );
}

