import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';

export async function POST(request: NextRequest) {
  try {
    const { fileName, totalParts } = await request.json();

    if (!fileName || !totalParts) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    // 删除所有临时分片文件
    for (let i = 1; i <= totalParts; i++) {
      const tempFileName = `temp/${fileName}.part${i}`;
      try {
        await minioClient.removeObject(BUCKET_NAME, tempFileName);
      } catch (error) {
        console.error(`Failed to delete part ${i}:`, error);
      }
    }

    return NextResponse.json({ 
      success: true 
    });
  } catch (error: any) {
    console.error('Abort multipart upload error:', error);
    return NextResponse.json(
      { error: error.message || '取消上传失败' },
      { status: 500 }
    );
  }
}
