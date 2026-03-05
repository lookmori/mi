import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';

// 使用内存存储分片信息，避免文件系统操作
const uploadSessions = new Map<string, {
  chunks: Map<number, Buffer>;
  totalChunks: number;
  fileName: string;
}>();

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const chunk = formData.get('chunk') as File;
    const fileName = formData.get('fileName') as string;
    const chunkIndex = parseInt(formData.get('chunkIndex') as string);
    const totalChunks = parseInt(formData.get('totalChunks') as string);

    if (!chunk || !fileName) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await chunk.arrayBuffer());
    const sessionKey = `${fileName}-${totalChunks}`;

    // 获取或创建上传会话
    if (!uploadSessions.has(sessionKey)) {
      uploadSessions.set(sessionKey, {
        chunks: new Map(),
        totalChunks,
        fileName,
      });
    }

    const session = uploadSessions.get(sessionKey)!;
    session.chunks.set(chunkIndex, buffer);

    // 检查是否所有分片都已上传
    if (session.chunks.size === totalChunks) {
      // 合并所有分片
      const buffers: Buffer[] = [];
      for (let i = 0; i < totalChunks; i++) {
        const chunkBuffer = session.chunks.get(i);
        if (!chunkBuffer) {
          uploadSessions.delete(sessionKey);
          return NextResponse.json(
            { error: `分片 ${i} 缺失` },
            { status: 400 }
          );
        }
        buffers.push(chunkBuffer);
      }
      
      const mergedBuffer = Buffer.concat(buffers);
      
      // 上传到MinIO
      await minioClient.putObject(
        BUCKET_NAME,
        fileName,
        mergedBuffer,
        mergedBuffer.length
      );

      // 清理会话
      uploadSessions.delete(sessionKey);

      return NextResponse.json({ 
        success: true, 
        fileName,
        completed: true 
      });
    }

    return NextResponse.json({ 
      success: true, 
      chunkIndex,
      completed: false,
      received: session.chunks.size,
      total: totalChunks
    });
  } catch (error: any) {
    console.error('Chunk upload error:', error);
    return NextResponse.json(
      { error: error.message || '上传失败' },
      { status: 500 }
    );
  }
}
