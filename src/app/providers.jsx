'use client'

import { Provider } from 'react-redux'
import { store } from '@/lib/store'
import { Toaster } from 'react-hot-toast'

export default function Providers({ children }) {
    return (
        <Provider store={store}>
            <Toaster 
                position="top-right" 
                toastOptions={{
                    style: {
                        borderRadius: '12px',
                        background: '#0f172a',
                        color: '#ffffff',
                        fontSize: '13px'
                    }
                }}
            />
            {children}
        </Provider>
    )
}
