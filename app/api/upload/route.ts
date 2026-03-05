import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB (Serverless平台限制)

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

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: '文件大小超过4MB，请使用分片上传' },
        { status: 413 }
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
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error.message || '上传失败' },
      { status: 500 }
    );
  }
}
