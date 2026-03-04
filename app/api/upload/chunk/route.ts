import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';
import { writeFile, readFile, unlink, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

const TEMP_DIR = join(tmpdir(), 'minio-uploads');

// 确保临时目录存在
async function ensureTempDir() {
  if (!existsSync(TEMP_DIR)) {
    await mkdir(TEMP_DIR, { recursive: true });
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureTempDir();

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
    const chunkPath = join(TEMP_DIR, `${fileName}.part${chunkIndex}`);
    
    // 保存分片
    await writeFile(chunkPath, buffer);

    // 检查是否所有分片都已上传
    const allChunksUploaded = await checkAllChunks(fileName, totalChunks);

    if (allChunksUploaded) {
      // 合并所有分片
      const mergedBuffer = await mergeChunks(fileName, totalChunks);
      
      // 上传到MinIO
      await minioClient.putObject(
        BUCKET_NAME,
        fileName,
        mergedBuffer,
        mergedBuffer.length
      );

      // 清理临时文件
      await cleanupChunks(fileName, totalChunks);

      return NextResponse.json({ 
        success: true, 
        fileName,
        completed: true 
      });
    }

    return NextResponse.json({ 
      success: true, 
      chunkIndex,
      completed: false 
    });
  } catch (error: any) {
    console.error('Chunk upload error:', error);
    return NextResponse.json(
      { error: error.message || '上传失败' },
      { status: 500 }
    );
  }
}

async function checkAllChunks(fileName: string, totalChunks: number): Promise<boolean> {
  for (let i = 0; i < totalChunks; i++) {
    const chunkPath = join(TEMP_DIR, `${fileName}.part${i}`);
    if (!existsSync(chunkPath)) {
      return false;
    }
  }
  return true;
}

async function mergeChunks(fileName: string, totalChunks: number): Promise<Buffer> {
  const buffers: Buffer[] = [];
  
  for (let i = 0; i < totalChunks; i++) {
    const chunkPath = join(TEMP_DIR, `${fileName}.part${i}`);
    const chunkBuffer = await readFile(chunkPath);
    buffers.push(chunkBuffer);
  }
  
  return Buffer.concat(buffers);
}

async function cleanupChunks(fileName: string, totalChunks: number): Promise<void> {
  for (let i = 0; i < totalChunks; i++) {
    const chunkPath = join(TEMP_DIR, `${fileName}.part${i}`);
    try {
      if (existsSync(chunkPath)) {
        await unlink(chunkPath);
      }
    } catch (error) {
      console.error(`Failed to delete chunk ${i}:`, error);
    }
  }
}
