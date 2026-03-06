import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';
import { PassThrough } from 'stream';

export const maxDuration = 300; // 5分钟超时

export async function POST(request: NextRequest) {
  try {
    const { fileName, totalParts } = await request.json();

    if (!fileName || !totalParts) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    // 使用流式处理合并分片，避免内存溢出
    const passThrough = new PassThrough();
    
    // 计算总大小
    let totalSize = 0;
    for (let i = 1; i <= totalParts; i++) {
      const tempFileName = `temp/${fileName}.part${i}`;
      try {
        const stat = await minioClient.statObject(BUCKET_NAME, tempFileName);
        totalSize += stat.size;
      } catch (error) {
        console.error(`Failed to stat part ${i}:`, error);
        throw new Error(`获取分片 ${i} 信息失败`);
      }
    }

    // 启动上传（异步）
    const uploadPromise = minioClient.putObject(
      BUCKET_NAME,
      fileName,
      passThrough,
      totalSize
    );

    // 逐个读取分片并写入流
    (async () => {
      try {
        for (let i = 1; i <= totalParts; i++) {
          const tempFileName = `temp/${fileName}.part${i}`;
          
          const stream = await minioClient.getObject(BUCKET_NAME, tempFileName);
          
          // 将分片数据传输到passThrough流
          await new Promise<void>((resolve, reject) => {
            stream.on('data', (chunk) => {
              if (!passThrough.write(chunk)) {
                stream.pause();
                passThrough.once('drain', () => stream.resume());
              }
            });
            stream.on('end', () => resolve());
            stream.on('error', reject);
          });
        }
        
        // 所有分片读取完成，关闭流
        passThrough.end();
      } catch (error) {
        passThrough.destroy(error as Error);
      }
    })();

    // 等待上传完成
    await uploadPromise;

    // 删除临时分片文件（异步，不等待）
    Promise.all(
      Array.from({ length: totalParts }, (_, i) => i + 1).map(async (i) => {
        const tempFileName = `temp/${fileName}.part${i}`;
        try {
          await minioClient.removeObject(BUCKET_NAME, tempFileName);
        } catch (error) {
          console.error(`Failed to delete part ${i}:`, error);
        }
      })
    ).catch(console.error);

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
