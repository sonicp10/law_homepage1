import { NextResponse, after } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import { sendAdminNotification } from '@/lib/mailer';

const consultationSchema = z.object({
  type: z.enum(['PHONE', 'VISIT']),
  name: z.string().nullable().optional(),
  phone: z.string().min(9, '연락처를 정확히 입력해주세요.'),
  location: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  visitDate: z.string().nullable().optional().refine(
    (value) => !value || !Number.isNaN(Date.parse(value)),
    { message: '유효한 방문 일자를 입력해주세요.' }
  ),
  visitTime: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validation = consultationSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: '입력값이 유효하지 않습니다.', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { type, name, phone, location, category, visitDate, visitTime, content } = validation.data;
    const safeName = (name || '').trim() || '익명';

    const newConsultation = await prisma.consultation.create({
      data: {
        type,
        name: safeName,
        phone,
        location: location || null,
        category: category || null,
        visitDate: visitDate ? new Date(visitDate) : null,
        visitTime: visitTime || null,
        content: content || null,
      },
    });

    // 관리자 이메일 알림: Next.js 16 after()로 즉시 응답 후 서버리스 백그라운드에서 안전하게 발송
    after(async () => {
      try {
        await sendAdminNotification({
          type: 'CONSULTATION',
          name: safeName,
          phone,
          subType: type,
          content: content || undefined,
        });
      } catch (mailError) {
        console.error('[Consultation Mailer after() Error]:', mailError);
      }
    });

    return NextResponse.json({ success: true, consultation: newConsultation });
  } catch (error: any) {
    console.error('Consultation POST Error:', error);
    return NextResponse.json({ error: '상담 요청 저장에 실패했습니다.' }, { status: 500 });
  }
}
