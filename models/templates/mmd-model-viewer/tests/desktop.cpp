#include <windows.h>
#include <d3d11.h>
#include <dxgi1_2.h>
#include <wrl/client.h>
#include <cstdio>
#include <cstdlib>
using Microsoft::WRL::ComPtr;
#define CHECK(expr) do { HRESULT hr = (expr); if (FAILED(hr)) { fprintf(stderr, "DXGI %d: %08lx\n", __LINE__, hr); return 1; } } while (0)

// 只读指定视口附近的小块，输出系统时间、帧号和累计帧数。不保存桌面图像。
int main(int argc, char** argv) {
  if (argc != 4) return 2;
  SetProcessDPIAware();
  int x = atoi(argv[1]), y = atoi(argv[2]);
  ComPtr<IDXGIFactory1> factory;
  CHECK(CreateDXGIFactory1(IID_PPV_ARGS(&factory)));
  ComPtr<IDXGIAdapter1> adapter;
  ComPtr<IDXGIOutput> output;
  DXGI_OUTPUT_DESC desc{};
  bool found = false;
  for (UINT i = 0; !found && factory->EnumAdapters1(i, &adapter) == S_OK; i++) {
    for (UINT j = 0; adapter->EnumOutputs(j, &output) == S_OK; j++) {
      CHECK(output->GetDesc(&desc));
      if (desc.AttachedToDesktop && PtInRect(&desc.DesktopCoordinates, POINT{x,y})) {
        found = true;
        break;
      }
    }
  }
  if (!found) return 3;
  x -= desc.DesktopCoordinates.left;
  y -= desc.DesktopCoordinates.top;
  ComPtr<ID3D11Device> device;
  ComPtr<ID3D11DeviceContext> context;
  CHECK(D3D11CreateDevice(adapter.Get(), D3D_DRIVER_TYPE_UNKNOWN, nullptr, 0, nullptr, 0,
                         D3D11_SDK_VERSION, &device, nullptr, &context));
  ComPtr<IDXGIOutput1> out;
  CHECK(output.As(&out));
  ComPtr<IDXGIOutputDuplication> dup;
  CHECK(out->DuplicateOutput(device.Get(), &dup));
  DEVMODEW mode{};
  mode.dmSize = sizeof(mode);
  if (!EnumDisplaySettingsW(desc.DeviceName, ENUM_CURRENT_SETTINGS, &mode)) return 4;
  if (desc.Rotation != DXGI_MODE_ROTATION_IDENTITY || x < 48 || y < 64 ||
      x+112 > desc.DesktopCoordinates.right-desc.DesktopCoordinates.left ||
      y+64 > desc.DesktopCoordinates.bottom-desc.DesktopCoordinates.top) return 5;
  D3D11_TEXTURE2D_DESC d{};
  d.Width = 160; d.Height = 128; d.MipLevels = d.ArraySize = d.SampleDesc.Count = 1;
  d.Format = DXGI_FORMAT_B8G8R8A8_UNORM;
  d.Usage = D3D11_USAGE_STAGING; d.CPUAccessFlags = D3D11_CPU_ACCESS_READ;
  ComPtr<ID3D11Texture2D> region;
  CHECK(device->CreateTexture2D(&d, nullptr, &region));
  D3D11_BOX box{UINT(x-48), UINT(y-64), 0, UINT(x-48)+d.Width, UINT(y-64)+d.Height, 1};
  LARGE_INTEGER freq;
  QueryPerformanceFrequency(&freq);
  printf("ready %lu\n", mode.dmDisplayFrequency);
  fflush(stdout);
  auto end = GetTickCount64() + atoi(argv[3]);
  while (GetTickCount64() < end) {
    DXGI_OUTDUPL_FRAME_INFO info{};
    ComPtr<IDXGIResource> resource;
    auto status = dup->AcquireNextFrame(100, &info, &resource);
    if (status == DXGI_ERROR_WAIT_TIMEOUT) continue;
    CHECK(status);
    if (!info.LastPresentTime.QuadPart) { CHECK(dup->ReleaseFrame()); continue; }
    ComPtr<ID3D11Texture2D> source;
    CHECK(resource.As(&source));
    context->CopySubresourceRegion(region.Get(), 0, 0, 0, 0, source.Get(), 0, &box);
    CHECK(dup->ReleaseFrame());
    D3D11_MAPPED_SUBRESOURCE map{};
    CHECK(context->Map(region.Get(), 0, D3D11_MAP_READ, 0, &map));
    unsigned id = 0;
    for (UINT row = 0; row < d.Height && !id; row++) {
      auto p = static_cast<unsigned char*>(map.pData) + row * map.RowPitch;
      unsigned long long bits = 0;
      for (UINT col = 0; col < d.Width; col++) {
        bits = (bits << 1) | (p[col*4+1] > 127);
        unsigned n = (bits >> 24) & 0xffffff;
        if (col >= 63 && (bits >> 48) == 0xa35c && (bits & 0xffffff) == (n ^ 0xffffff)) {
          id = n;
          break;
        }
      }
    }
    context->Unmap(region.Get(), 0);
    printf("%.6f %u %u\n", 1000.0 * info.LastPresentTime.QuadPart / freq.QuadPart, id, info.AccumulatedFrames);
  }
}
