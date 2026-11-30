import { useState } from 'react';
import { StallScene } from './StallScene';
import { useShop } from '../lib/shop';

interface Props {
  /** 오후 5시 이후인가 */
  lit: boolean;
  children: React.ReactNode;
}

/**
 * 노점 사진이 화면을 가득 채우는 홈 장면.
 * 배경 이미지를 못 불러오면 기존 SVG 노점(StallScene)으로 떨어진다.
 * 위치 조정은 전부 home-scene.css 의 CSS 변수로 한다.
 */
export function StallPhotoScene({ lit, children }: Props) {
  const [bgFailed, setBgFailed] = useState(false);
  const shop = useShop();

  // 젤라또 가게 테마 (2026-11-29) — 파스텔 젤라또 진열대. 실내라 노을·김이 없다.
  // 가로로 긴 그림이라 폭에 맞춰 아래에 두고, 위는 그림의 벽 색으로 이어 칠한다(home-scene.css).
  if (shop === 'gelato') {
    return (
      <div className="stall-photo scene-home is-gelato" data-lit={false}>
        <img
          className="stall-photo-bg gelato-bg"
          src={`${import.meta.env.BASE_URL}images/gelato-display.png`}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
        <div className="stall-photo-content">{children}</div>
      </div>
    );
  }

  if (bgFailed) {
    return <StallScene lit={lit}>{children}</StallScene>;
  }

  return (
    // 2026-11-30 — 사용자가 준 클레이 질감 노점 그림(노을·김이 그림에 들어 있다).
    // 2:3 그림이라 화면을 꽉 채우면 찜기·차양 끝이 잘려서, 폭에 맞춰 아래에 두고 위는 하늘 색으로 잇는다.
    // 예전에 얹던 움직이는 김은 그림의 김과 자리가 어긋나서 뺐다.
    <div className="stall-photo scene-home is-bungeo" data-lit={lit}>
      <img
        className="stall-photo-bg bungeo-bg"
        src={`${import.meta.env.BASE_URL}images/stall-bg.png`}
        alt=""
        aria-hidden="true"
        draggable={false}
        onError={() => setBgFailed(true)}
      />

      <div className="stall-photo-content">{children}</div>
    </div>
  );
}
