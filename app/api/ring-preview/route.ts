import { NextResponse, NextRequest } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url)
        const style = searchParams.get('style')
        const shape = searchParams.get('shape')
        const carat = searchParams.get('carat')
        const metal = searchParams.get('metal')
        const setting = searchParams.get('setting')

        if (!style || !shape || !carat || !metal || !setting) {
            return NextResponse.json({ error: 'Missing parameters' }, { status: 400 })
        }

        // 1. Check centralized Mangrove Price Manager combinations first
        const pricingHubUrl =
            process.env.MANGROVE_PRICING_API_URL ||
            'https://mangrove-price-manager-production.up.railway.app/api/ring-studio'
        const pricingShop = process.env.MANGROVE_SHOP_DOMAIN || 'm08tzc-fs.myshopify.com'
        try {
            const hubUrl = `${pricingHubUrl}?shop=${encodeURIComponent(pricingShop)}&style=${encodeURIComponent(style)}&shape=${encodeURIComponent(shape)}&carat=${encodeURIComponent(carat)}&metal=${encodeURIComponent(metal)}&setting=${encodeURIComponent(setting)}`
            const hubRes = await fetch(hubUrl, { cache: 'no-store' })
            if (hubRes.ok) {
                const hubJson = await hubRes.json()
                if (hubJson?.found && hubJson?.view1Url) {
                    return NextResponse.json({
                        view1Url: hubJson.view1Url,
                        view2Url: hubJson.view2Url || hubJson.view1Url,
                        source: 'mangrove-price-manager',
                    })
                }
            }
        } catch {
            // Fall back to local Prisma / Cloudinary combinations
        }

        const combo = await prisma.ringCombinationImage.findUnique({
            where: {
                styleSlug_shapeSlug_carat_metal_settingSlug: {
                    styleSlug: style,
                    shapeSlug: shape,
                    carat,
                    metal,
                    settingSlug: setting,
                }
            }
        })

        if (!combo) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 })
        }

        return NextResponse.json({
            view1Url: combo.view1Url,
            view2Url: combo.view2Url,
        })
    } catch (error) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
