import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const fileName = searchParams.get('name');

    if (!fileName) {
      return NextResponse.json(
        { error: '文件名不能为空' },
        { status: 400 }
      );
    }

    const dataStream = await minioClient.getObject(BUCKET_NAME, fileName);
    const chunks: Buffer[] = [];

    for await (const chunk of dataStream) {
      chunks.push(chunk);
    }

    const buffer = Buffer.concat(chunks);
    const content = buffer.toString('utf-8');

    return NextResponse.json({ content, fileName });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || '预览失败' },
      { status: 500 }
    );
  }
}
