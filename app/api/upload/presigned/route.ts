import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';

export async function POST(request: NextRequest) {
  try {
    const { fileName, fileSize } = await request.json();

    if (!fileName) {
      return NextResponse.json(
        { error: '缺少文件名' },
        { status: 400 }
      );
    }

    // 生成预签名URL，有效期15分钟
    const presignedUrl = await minioClient.presignedPutObject(
      BUCKET_NAME,
      fileName,
      15 * 60
    );

    return NextResponse.json({ 
      success: true, 
      uploadUrl: presignedUrl,
      fileName 
    });
  } catch (error: any) {
    console.error('Presigned URL error:', error);
    return NextResponse.json(
      { error: error.message || '生成上传链接失败' },
      { status: 500 }
    );
  }
}
