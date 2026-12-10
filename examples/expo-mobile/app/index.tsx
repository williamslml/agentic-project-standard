import { Text, View } from 'react-native';
import { nextEvent } from '@/features/events/next';

export default function Home() {
  return <View><Text>Próximo: {nextEvent([])?.title ?? 'nada'}</Text></View>;
}
