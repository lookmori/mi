import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';
import { Readable } from 'stream';

export async function GET() {
  try {
    const stream = minioClient.listObjects(BUCKET_NAME, '', true);
    const files: any[] = [];

    for await (const obj of stream) {
      // 过滤掉temp目录中的临时文件
      if (!obj.name?.startsWith('temp/')) {
        files.push({
          name: obj.name,
          size: obj.size,
          lastModified: obj.lastModified,
        });
      }
    }

    return NextResponse.json({ files });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || '获取文件列表失败' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const fileName = searchParams.get('name');

    if (!fileName) {
      return NextResponse.json(
        { error: '文件名不能为空' },
        { status: 400 }
      );
    }

    await minioClient.removeObject(BUCKET_NAME, fileName);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || '删除文件失败' },
      { status: 500 }
    );
  }
}
