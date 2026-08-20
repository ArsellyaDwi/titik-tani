import { createSlice } from '@reduxjs/toolkit'
import { commodities, priceRecords } from '@/lib/commodityData'
import { analyzeCommodityData } from '@/lib/analysis'
import { calculatePredictions } from '@/lib/prediction'

const initialList = commodities.map(c => {
    const matchingPrices = priceRecords.filter(r => r.commodity_id === c.id || r.slug === c.slug)
    const analysis = analyzeCommodityData(c, matchingPrices)
    const predictions = calculatePredictions(analysis.historicalPrices || [], c.id)

    return {
        ...c,
        region: 'Jawa Barat',
        province: 'Jawa Barat',
        price: analysis.currentPrice || c.price,
        change_percent: analysis.changePercentage,
        changePercentage: analysis.changePercentage,
        trend: analysis.trend || 'Stabil',
        recommendation: analysis.recommendation || 'Pantau',
        mrp: Math.round((analysis.currentPrice || c.price) * 1.1),
        analysis,
        predictions
    }
})

const productSlice = createSlice({
    name: 'product',
    initialState: {
        list: initialList,
        selectedRegion: 'Jawa Barat',
        selectedCommodity: null,
        loading: false
    },
    reducers: {
        setProducts: (state, action) => {
            state.list = action.payload
        },
        setSelectedRegion: (state, action) => {
            state.selectedRegion = action.payload
        },
        addProduct: (state, action) => {
            state.list.unshift(action.payload)
        },
        updateProductPrice: (state, action) => {
            const { id, newPrice, source } = action.payload
            const item = state.list.find(p => p.id === id || p.slug === id)
            if (item) {
                item.price = Number(newPrice)
                const updatedRecords = [
                    ...priceRecords.filter(r => r.commodity_id === id || r.slug === item.slug),
                    {
                        commodity_id: item.id,
                        slug: item.slug,
                        price: Number(newPrice),
                        date: new Date().toISOString().split('T')[0],
                        recorded_date: new Date().toISOString().split('T')[0],
                        source: source || 'Update Data'
                    }
                ]
                item.analysis = analyzeCommodityData(item, updatedRecords)
                item.predictions = calculatePredictions(item.analysis.historicalPrices || [], item.id)
                item.trend = item.analysis.trend
                item.recommendation = item.analysis.recommendation
                item.change_percent = item.analysis.changePercentage
            }
        },
        setSelectedCommodity: (state, action) => {
            state.selectedCommodity = action.payload
        }
    }
})

export const { setProducts, setSelectedRegion, addProduct, updateProductPrice, setSelectedCommodity } = productSlice.actions
export default productSlice.reducer
