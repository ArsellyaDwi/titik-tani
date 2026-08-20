import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { RAW_COMMODITIES } from '../src/lib/commodityData.js';
import { calculatePredictions, MODEL_NAME } from '../src/lib/prediction.js';
import { analyzeCommodityData } from '../src/lib/analysis.js';

dotenv.config();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!url || !key) {
    console.error('Supabase URL or Key is missing.');
    process.exit(1);
}

const supabase = createClient(url, key);

async function seed() {
    console.log('--- SEEDING SUPABASE WITH 12 COMMODITIES FOR JAWA BARAT ---');

    // 1. Delete existing data
    console.log('1. Cleaning up existing predictions...');
    const { error: delPredErr } = await supabase.from('price_predictions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (delPredErr) console.error('Error deleting predictions:', delPredErr);

    console.log('2. Cleaning up existing commodity prices...');
    const { error: delPriceErr } = await supabase.from('commodity_prices').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (delPriceErr) console.error('Error deleting prices:', delPriceErr);

    console.log('3. Cleaning up existing commodities...');
    const { error: delComErr } = await supabase.from('commodities').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (delComErr) console.error('Error deleting commodities:', delComErr);

    // 2. Prepare 12 commodities
    console.log('4. Inserting 12 Jawa Barat commodities...');
    const commoditiesToInsert = RAW_COMMODITIES.map(c => {
        const history = c.history;
        const n = history.length;
        const latest = history[n - 1].price;
        const prev = history[n - 2].price;
        const changePct = Number((((latest - prev) / prev) * 100).toFixed(1));

        const analysisResult = analyzeCommodityData({ id: c.id, slug: c.slug, price: latest }, history);

        return {
            name: c.name,
            slug: c.slug,
            category: c.category,
            region: 'Jawa Barat',
            price: latest,
            unit: 'kg',
            change_percent: changePct,
            trend: analysisResult.trend,
            recommendation: analysisResult.recommendation,
            description: c.description || 'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
            analysis: analysisResult.analysis,
            image_url: `/assets/images/${c.slug}.jpg`,
            is_popular: Boolean(c.is_popular)
        };
    });

    const { data: insertedComms, error: insComErr } = await supabase
        .from('commodities')
        .insert(commoditiesToInsert)
        .select('*');

    if (insComErr) {
        console.error('Error inserting commodities:', insComErr);
        return;
    }
    console.log(`✓ Inserted ${insertedComms.length} commodities.`);

    // Map slug to database UUID
    const slugToId = {};
    insertedComms.forEach(c => {
        slugToId[c.slug] = c.id;
    });

    // 3. Insert 96 historical records (8 dates per commodity)
    console.log('5. Inserting 96 historical records (2026-08-13 s/d 2026-08-20)...');
    const priceRecordsToInsert = [];
    RAW_COMMODITIES.forEach(c => {
        const commId = slugToId[c.slug];
        c.history.forEach(h => {
            priceRecordsToInsert.push({
                commodity_id: commId,
                price: h.price,
                recorded_date: h.date
            });
        });
    });

    const { data: insertedPrices, error: insPriceErr } = await supabase
        .from('commodity_prices')
        .insert(priceRecordsToInsert)
        .select('*');

    if (insPriceErr) {
        console.error('Error inserting price records:', insPriceErr);
        return;
    }
    console.log(`✓ Inserted ${insertedPrices.length} historical price records.`);

    // 4. Generate & Insert 36 predictions (3 horizons: 3, 6, 8 days)
    console.log('6. Generating & inserting 36 predictions (3, 6, 8 days)...');
    const predictionsToInsert = [];
    RAW_COMMODITIES.forEach(c => {
        const commId = slugToId[c.slug];
        const preds = calculatePredictions(c.history, commId);
        preds.forEach(p => {
            predictionsToInsert.push({
                commodity_id: commId,
                predicted_date: p.predicted_date,
                predicted_price: p.predicted_price,
                confidence: p.confidence,
                model_name: p.model_name || MODEL_NAME
            });
        });
    });

    const { data: insertedPreds, error: insPredErr } = await supabase
        .from('price_predictions')
        .insert(predictionsToInsert)
        .select('*');

    if (insPredErr) {
        console.error('Error inserting predictions:', insPredErr);
        return;
    }
    console.log(`✓ Inserted ${insertedPreds.length} prediction records.`);

    // 5. Verify counts
    const { count: cCount } = await supabase.from('commodities').select('*', { count: 'exact', head: true });
    const { count: pCount } = await supabase.from('commodity_prices').select('*', { count: 'exact', head: true });
    const { count: predCount } = await supabase.from('price_predictions').select('*', { count: 'exact', head: true });

    console.log(`\n--- VERIFIKASI SUPABASE ---`);
    console.log(`Tabel commodities: ${cCount} baris (Target: 12)`);
    console.log(`Tabel commodity_prices: ${pCount} baris (Target: 96)`);
    console.log(`Tabel price_predictions: ${predCount} baris (Target: 36)`);
    console.log(`---------------------------\n`);
}

seed().catch(err => {
    console.error('Seed script failed:', err);
});
