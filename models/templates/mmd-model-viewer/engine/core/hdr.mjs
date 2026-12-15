// 在解码器按声明尺寸分配浮点像素前校验文件头，服务端与浏览器共用。
export function checkHDR(bytes) {
  const header = new TextDecoder().decode(bytes.subarray(0, 8192));
  const [fields, resolution] = header.split('\n\n', 2);
  const match = /^-Y (\d+) \+X (\d+)\n/.exec(resolution);
  if (
    !/^#\?(RADIANCE|RGBE)\n/.test(fields) ||
    !fields.split('\n').includes('FORMAT=32-bit_rle_rgbe') ||
    !match
  )
    throw Error('需要 Radiance RGBE 环境贴图');
  const [, h, w] = match.map(Number);
  if (!h || !w || h > 4096 || w > 8192 || w * h > 8388608)
    throw Error('环境贴图上限为 838 万像素，建议使用 4096 × 2048');
}
