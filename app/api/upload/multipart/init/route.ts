import { NextRequest, NextResponse } from 'next/server';
import { minioClient, BUCKET_NAME } from '@/lib/minio';

export async function POST(request: NextRequest) {
  try {
    const { fileName, partNumber, totalParts } = await request.json();

    if (!fileName || !partNumber) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    // 为分片生成唯一的临时文件名
    const tempFileName = `temp/${fileName}.part${partNumber}`;

    // 生成预签名URL，有效期15分钟
    const presignedUrl = await minioClient.presignedPutObject(
      BUCKET_NAME,
      tempFileName,
      15 * 60
    );

    // 替换为公网地址
    const publicEndpoint = process.env.MINIO_PUBLIC_ENDPOINT;
    const publicPort = process.env.MINIO_PUBLIC_PORT;
    const publicUseSSL = process.env.MINIO_PUBLIC_USE_SSL === 'true';
    
    let finalUrl = presignedUrl;
    
    if (publicEndpoint) {
      const internalEndpoint = process.env.MINIO_ENDPOINT || 'localhost';
      const internalPort = process.env.MINIO_PORT || '9000';
      const internalUseSSL = process.env.MINIO_USE_SSL === 'true';
      
      const internalProtocol = internalUseSSL ? 'https' : 'http';
      const publicProtocol = publicUseSSL ? 'https' : 'http';
      
      const internalHost = `${internalProtocol}://${internalEndpoint}:${internalPort}`;
      const publicHost = `${publicProtocol}://${publicEndpoint}:${publicPort}`;
      
      finalUrl = presignedUrl.replace(internalHost, publicHost);
    }

    return NextResponse.json({ 
      success: true, 
      uploadUrl: finalUrl,
      tempFileName
    });
  } catch (error: any) {
    console.error('Get chunk URL error:', error);
    return NextResponse.json(
      { error: error.message || '获取上传链接失败' },
      { status: 500 }
    );
  }
}
