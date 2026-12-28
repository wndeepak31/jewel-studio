import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function POST(request: Request) {
    try {
        const {
            ringStyleId,
            metalId,
            diamondId, // This is the Quality ID
            settingId,
            caratOptionId,
            shapeId,
        } = await request.json()

        const [ringStyle, metal, diamond, setting, caratOption, globalSettings, diamondRate, shape] = await Promise.all([
            prisma.ringStyle.findUnique({ where: { id: ringStyleId } }),
            prisma.metal.findUnique({ where: { id: metalId } }),
            prisma.diamond.findUnique({ where: { id: diamondId } }),
            prisma.setting.findUnique({ where: { id: settingId } }),
            prisma.caratOption.findUnique({ where: { id: caratOptionId } }),
            prisma.globalSettings.findUnique({ where: { id: 'global' } }),
            // Fetch precise shape-specific rate for this quality
            (shapeId && caratOptionId && diamondId) ? prisma.diamondRate.findUnique({
                where: {
                    shapeId_caratOptionId_diamondId: {
                        shapeId,
                        caratOptionId,
                        diamondId,
                    }
                }
            }) : null,
            shapeId ? prisma.shape.findUnique({ where: { id: shapeId } }) : null,
        ])

        if (!ringStyle || !metal || !diamond || !setting || !caratOption || !globalSettings) {
            return NextResponse.json({ error: 'Missing or invalid selection data' }, { status: 400 })
        }

        // 1. Determine purity factor
        const purityKarat = parseFloat(metal.purity.replace('K', '')) || 14
        const metalPurity = purityKarat / 24

        // Primary: Calculate live price using centralized Mangrove Price Manager hub
        const pricingHubUrl =
            process.env.MANGROVE_PRICING_API_URL ||
            'https://mangrove-price-manager-production.up.railway.app/api/ring-studio'
        const pricingShop = process.env.MANGROVE_SHOP_DOMAIN || 'm08tzc-fs.myshopify.com'
        const purityKey = purityKarat >= 18 ? '18K' : purityKarat <= 10 ? '9K' : '14K'
        const diamondClarity = (diamond.clarity || '').toUpperCase()
        const mappedQuality = diamondClarity.includes('VVS') ? 'VVS-GH' : 'VS-GH'

        try {
            const hubRes = await fetch(pricingHubUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    shop: pricingShop,
                    ringStyleId: ringStyle.name,
                    headStyleId: setting.name,
                    shape: shape?.name || 'Round',
                    carat: caratOption.value,
                    purity: purityKey,
                    quality: mappedQuality,
                }),
                cache: 'no-store',
            })
            if (hubRes.ok) {
                const hubJson = await hubRes.json()
                const b = hubJson?.breakdown
                if (hubJson?.ok && b && Number.isFinite(b.finalPrice)) {
                    return NextResponse.json({
                        finalPrice: Math.round(b.finalPrice),
                        source: 'mangrove-price-manager',
                        breakdown: {
                            goldRate24k: Math.round(b.metalRatePerGram / metalPurity),
                            metalPurity,
                            purityLabel: metal.purity,
                            shankWeight: b.shankWeightGrams,
                            headWeight: b.headWeightGrams,
                            totalWeight: b.totalGoldWeightGrams,
                            goldCost: Math.round(b.metalCost),
                            labourRate: b.makingRatePerGram,
                            totalLabour: Math.round(b.makingCost),
                            diamondPrice: Math.round(b.centerDiamond?.cost || 0),
                            sideStoneWeight: b.sideDiamonds?.carat || 0,
                            sideStoneRate: b.sideDiamonds?.ratePerCt || 0,
                            sideStoneCost: Math.round(b.sideDiamonds?.cost || 0),
                            usingShapeRate: true,
                            matchedSieve: b.centerDiamond?.matchedSieve || '-',
                            taxPercent: b.taxPercent || 0,
                            taxAmount: Math.round(b.taxAmount || 0),
                            ringPrice: Math.round(b.finalPrice),
                        }
                    })
                }
            }
        } catch (hubErr) {
            console.warn('Mangrove Price Manager hub unreachable, falling back to local pricing:', hubErr)
        }

        // 2. Get correct weights based on purity
        const shankWeight = purityKarat >= 18 ? ringStyle.weight18k : ringStyle.weight14k
        const headWeight = purityKarat >= 18 ? setting.weight18k : setting.weight14k
        const totalWeight = shankWeight + headWeight

        // 3. Gold cost = (Shank Weight + Head Weight) × Gold Rate (24K) × Metal Purity
        const goldCost = totalWeight * globalSettings.goldRate * metalPurity

        // 4. Labour = (Shank Weight + Head Weight) × Labour Rate
        const labourRate = globalSettings.labourRate || 2000
        const totalLabour = totalWeight * labourRate

        // 5. Diamond Price - Use shape+quality specific rate if available, fallback to diamond.pricePerCarat * caratValue
        const diamondPrice = diamondRate ? diamondRate.rate : (diamond.pricePerCarat * caratOption.value)

        // 6. Side Stone Cost = Style Side Stone Weight × Side Stone Rate
        const sideStoneWeight = ringStyle.sideStoneWeight || 0
        const sideStoneRate = globalSettings.sideStoneRate || 45000
        const sideStoneCost = sideStoneWeight * sideStoneRate

        // 7. Ring Price = Gold Cost + Labour + Diamond Price + Side Stone Cost
        const ringPrice = goldCost + totalLabour + diamondPrice + sideStoneCost

        return NextResponse.json({
            finalPrice: Math.round(ringPrice),
            breakdown: {
                goldRate24k: globalSettings.goldRate,
                metalPurity,
                purityLabel: metal.purity,
                shankWeight,
                headWeight,
                totalWeight,
                goldCost: Math.round(goldCost),
                labourRate: globalSettings.labourRate,
                totalLabour: Math.round(totalLabour),
                diamondPrice: Math.round(diamondPrice),
                sideStoneWeight,
                sideStoneRate,
                sideStoneCost: Math.round(sideStoneCost),
                usingShapeRate: !!diamondRate,
                ringPrice: Math.round(ringPrice),
            }
        })
    } catch (error) {
        console.error('Pricing calculation error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
