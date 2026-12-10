import { NextResponse, after } from 'next/server';
import prisma from '@/lib/prisma';
import * as z from 'zod';
import { sendAdminNotification } from '@/lib/mailer';

const extraInfoSchema = z
  .object({
    occupation: z.string().optional(),
    monthlyIncome: z.string().optional(),
    maritalStatus: z.string().optional(),
    dependents: z.string().optional(),
    housingType: z.string().optional(),
    assets: z.array(z.string()).optional(),
    hasMajorAssets: z.string().optional(),
    totalDebt: z.string().optional(),
    debtTypes: z.array(z.string()).optional(),
    debtComposition: z.string().optional(),
    debtReasons: z.array(z.string()).optional(),
    debtReason: z.string().optional(),
    reliefHistory: z.string().optional(),
    specialConditions: z.array(z.string()).optional(),
    recentLoans: z.string().optional(),
    additionalMemo: z.string().optional(),
  })
  .passthrough();

const leadSchema = z.object({
  name: z.string().nullable().optional(),
  phone: z.string().min(9),
  location: z.string().nullable().optional(),
  debtAmount: z.string().nullable().optional(),
  preferredType: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
  source: z.string().optional(),
  extraInfo: extraInfoSchema.nullable().optional(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const validation = leadSchema.safeParse(json);

    if (!validation.success) {
      return NextResponse.json(
        { error: '입력 데이터가 유효하지 않습니다.', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { name, phone, location, debtAmount, preferredType, content, source, extraInfo } = validation.data;
    const safeName = (name || '').trim() || '익명';

    const lead = await prisma.lead.create({
      data: {
        name: safeName,
        phone,
        location: location || null,
        debtAmount: debtAmount || null,
        preferredType: preferredType || null,
        content: content || null,
        source: source || 'UNKNOWN',
        extraInfo: extraInfo ? (extraInfo as any) : undefined,
      },
    });

    console.log('API LEAD CREATED SUCCESS:', lead.id);

    // 관리자 이메일 알림: Next.js 16 after()로 사용자 응답을 지연시키지 않고 Vercel 서버리스 백그라운드에서 안전하게 완료
    after(async () => {
      try {
        await sendAdminNotification({
          type: 'DIAGNOSIS',
          name: safeName,
          phone,
          debtAmount: debtAmount || undefined,
          content: content || undefined,
          source: source || undefined,
        });
      } catch (mailError) {
        console.error('[Lead Mailer after() Error]:', mailError);
      }
    });

    return NextResponse.json({ success: true, lead });
  } catch (error: any) {
    console.error('CRITICAL Lead creation error:', error);
    return NextResponse.json(
      { error: '데이터 저장 중 오류가 발생했습니다.', details: error.message },
      { status: 500 }
    );
  }
}
