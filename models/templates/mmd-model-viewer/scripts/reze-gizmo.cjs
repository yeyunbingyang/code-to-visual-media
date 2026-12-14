// reze-engine 0.78.0 的骨骼点已转换到世界坐标，但旋转环绘制与拾取仍在模型局部空间。
// 只在主编辑器编译期间补足根变换。固定补丁匹配数量，升级依赖时必须重新核对。
module.exports = function transformGizmo(source) {
  const replace = (from, to, count) => {
    if (source.split(from).length - 1 !== count) throw Error('请复核 Reze 的骨骼坐标转换 ' + from);
    source = source.replaceAll(from, to);
  };
  replace(
    'const bonePos = boneMat.getPosition();',
    `
    const localPoint = boneMat.getPosition();
    const rootScale = inst.model.scale;
    const bonePos = inst.model.position.add(Quat.rotateVec(inst.model.rotation,
      new Vec3(localPoint.x * rootScale, localPoint.y * rootScale, localPoint.z * rootScale)));
  `,
    2
  );
  replace(
    '= boneMat.toQuat().normalize();',
    '= inst.model.rotation.multiply(boneMat.toQuat()).normalize();',
    2
  );
  replace(
    'parentWorldRot.clone().conjugate()',
    'inst.model.rotation.multiply(parentWorldRot).conjugate()',
    1
  );
  return source;
};
