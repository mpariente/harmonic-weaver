import { Toaster } from 'sonner';
import ChordGenerator from '@/pages/ChordGenerator';

export default function App() {
    return (
        <>
            <ChordGenerator />
            <Toaster
                theme="dark"
                position="bottom-center"
                richColors
                closeButton
                toastOptions={{
                    style: {
                        background: 'rgb(15 23 42)',
                        border: '1px solid rgb(51 65 85)',
                        color: 'rgb(226 232 240)'
                    }
                }}
            />
        </>
    );
}
