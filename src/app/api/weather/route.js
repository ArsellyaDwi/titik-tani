import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

export async function GET() {
    try {
        const filePath = path.join(
            process.cwd(),
            'python',
            'hasil_cuaca_jabar.json'
        )

        if (!fs.existsSync(filePath)) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'File hasil_cuaca_jabar.json tidak ditemukan.'
                },
                { status: 404 }
            )
        }

        const file = fs.readFileSync(filePath, 'utf-8')
        const data = JSON.parse(file)

        return NextResponse.json({
            success: true,
            data
        })
    } catch (error) {
        console.error('WEATHER API ERROR:', error)

        return NextResponse.json(
            {
                success: false,
                error: 'Gagal membaca data cuaca.'
            },
            { status: 500 }
        )
    }
}