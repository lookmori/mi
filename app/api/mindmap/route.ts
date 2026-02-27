import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';

const MINDMAP_PREFIX = 'mindmaps/';

export async function GET() {
  try {
    const stream = minioClient.listObjects(BUCKET_NAME, MINDMAP_PREFIX, true);
    const files: any[] = [];

    for await (const obj of stream) {
      if (obj.name && obj.name !== MINDMAP_PREFIX) {
        files.push({
          name: obj.name.replace(MINDMAP_PREFIX, ''),
          size: obj.size,
          lastModified: obj.lastModified,
        });
      }
    }

    return NextResponse.json({ files });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || '获取思维导图列表失败' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { fileName, content } = await request.json();

    if (!fileName) {
      return NextResponse.json(
        { error: '文件名不能为空' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(JSON.stringify(content));
    const fullPath = MINDMAP_PREFIX + fileName;

    await minioClient.putObject(
      BUCKET_NAME,
      fullPath,
      buffer,
      buffer.length,
      {
        'Content-Type': 'application/json',
      }
    );

    return NextResponse.json({ success: true, fileName });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || '保存失败' },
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

    const fullPath = MINDMAP_PREFIX + fileName;
    await minioClient.removeObject(BUCKET_NAME, fullPath);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || '删除失败' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const fileName = searchParams.get('name');

    if (!fileName) {
      return NextResponse.json(
        { error: '文件名不能为空' },
        { status: 400 }
      );
    }

    const fullPath = MINDMAP_PREFIX + fileName;
    const dataStream = await minioClient.getObject(BUCKET_NAME, fullPath);
    const chunks: Buffer[] = [];

    for await (const chunk of dataStream) {
      chunks.push(chunk);
    }

    const buffer = Buffer.concat(chunks);
    const content = JSON.parse(buffer.toString('utf-8'));

    return NextResponse.json({ content, fileName });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || '加载失败' },
      { status: 500 }
    );
  }
}
