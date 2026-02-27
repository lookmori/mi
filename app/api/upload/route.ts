import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: '请选择文件' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    
    await minioClient.putObject(
      BUCKET_NAME,
      file.name,
      buffer,
      buffer.length,
      {
        'Content-Type': file.type,
      }
    );

    return NextResponse.json({ success: true, fileName: file.name });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || '上传失败' },
      { status: 500 }
    );
  }
}
