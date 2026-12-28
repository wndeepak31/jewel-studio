import { NextResponse } from 'next/server'

export async function POST(request: Request) {
    try {
        const { price, properties, image } = await request.json()

        const SHOPIFY_DOMAIN = process.env.SHOPIFY_STORE_DOMAIN
        const ACCESS_TOKEN = process.env.SHOPIFY_ACCESS_TOKEN

        if (!SHOPIFY_DOMAIN || !ACCESS_TOKEN) {
            return NextResponse.json({ error: 'Shopify credentials not configured' }, { status: 500 })
        }

        const response = await fetch(`https://${SHOPIFY_DOMAIN}/admin/api/2024-01/draft_orders.json`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Shopify-Access-Token': ACCESS_TOKEN,
            },
            body: JSON.stringify({
                draft_order: {
                    line_items: [
                        {
                            title: "Custom Lab Grown Diamond Ring",
                            price: price,
                            quantity: 1,
                            properties: [
                                ...Object.entries(properties)
                                    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== '')
                                    .map(([name, value]) => ({ name, value: String(value) })),
                                ...(image ? [{ name: "_Ring Preview", value: image }] : [])
                            ]
                        }
                    ],
                    applied_discount: null,
                    notes: "Created via Ring Studio Builder"
                }
            })
        })

        const data = await response.json()
        
        if (!response.ok) {
            console.error('Shopify Draft Order Error:', data)
            return NextResponse.json({ error: 'Failed to create Shopify order' }, { status: 500 })
        }

        let checkoutUrl = String(data.draft_order.invoice_url || '')
        if (checkoutUrl) {
            const sep = checkoutUrl.includes('?') ? '&' : '?'
            checkoutUrl = `${checkoutUrl}${sep}locale=en-IN`
        }

        return NextResponse.json({ checkout_url: checkoutUrl })
    } catch (error: any) {
        console.error('Checkout API error:', error)
        return NextResponse.json({ 
            error: 'Internal Server Error', 
            details: error.message || 'Unknown error'
        }, { status: 500 })
    }
}
