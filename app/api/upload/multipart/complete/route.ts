import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';
import { Readable } from 'stream';

export async function POST(request: NextRequest) {
  try {
    const { fileName, totalParts } = await request.json();

    if (!fileName || !totalParts) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    // 下载所有分片并合并
    const chunks: Buffer[] = [];
    
    for (let i = 1; i <= totalParts; i++) {
      const tempFileName = `temp/${fileName}.part${i}`;
      
      try {
        const stream = await minioClient.getObject(BUCKET_NAME, tempFileName);
        const buffers: Buffer[] = [];
        
        await new Promise<void>((resolve, reject) => {
          stream.on('data', (chunk) => buffers.push(chunk));
          stream.on('end', () => resolve());
          stream.on('error', reject);
        });
        
        chunks.push(Buffer.concat(buffers));
      } catch (error) {
        console.error(`Failed to get part ${i}:`, error);
        throw new Error(`获取分片 ${i} 失败`);
      }
    }

    // 合并所有分片
    const mergedBuffer = Buffer.concat(chunks);

    // 上传合并后的文件
    await minioClient.putObject(
      BUCKET_NAME,
      fileName,
      mergedBuffer,
      mergedBuffer.length
    );

    // 删除临时分片文件
    for (let i = 1; i <= totalParts; i++) {
      const tempFileName = `temp/${fileName}.part${i}`;
      try {
        await minioClient.removeObject(BUCKET_NAME, tempFileName);
      } catch (error) {
        console.error(`Failed to delete part ${i}:`, error);
      }
    }

    return NextResponse.json({ 
      success: true, 
      fileName 
    });
  } catch (error: any) {
    console.error('Complete multipart upload error:', error);
    return NextResponse.json(
      { error: error.message || '完成上传失败' },
      { status: 500 }
    );
  }
}
