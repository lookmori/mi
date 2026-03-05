import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';
import { Readable } from 'stream';

export const runtime = 'nodejs';
export const maxDuration = 300; // 5分钟

export async function PUT(request: NextRequest) {
  try {
    const fileName = request.nextUrl.searchParams.get('fileName');
    
    if (!fileName) {
      return NextResponse.json(
        { error: '缺少文件名' },
        { status: 400 }
      );
    }

    // 获取Content-Type和Content-Length
    const contentType = request.headers.get('content-type') || 'application/octet-stream';
    const contentLength = request.headers.get('content-length');
    
    if (!contentLength) {
      return NextResponse.json(
        { error: '缺少Content-Length' },
        { status: 400 }
      );
    }

    const size = parseInt(contentLength);

    // 将请求体转换为可读流
    const buffer = Buffer.from(await request.arrayBuffer());
    
    // 上传到MinIO
    await minioClient.putObject(
      BUCKET_NAME,
      fileName,
      buffer,
      size,
      {
        'Content-Type': contentType,
      }
    );

    return NextResponse.json({ 
      success: true, 
      fileName 
    });
  } catch (error: any) {
    console.error('Proxy upload error:', error);
    return NextResponse.json(
      { error: error.message || '上传失败' },
      { status: 500 }
    );
  }
}
