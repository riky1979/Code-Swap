import {
  ArrowLeft,
  FileArchive,
  FileText,
  KeyRound,
  LifeBuoy,
  ListChecks,
  TerminalSquare,
} from "lucide-react";
import Link from "next/link";
import { AssetContentPreview } from "./AssetContentPreview";
import { DownloadAssetButton } from "./DownloadAssetButton";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { SellerInquiryForm } from "@/components/SellerInquiryForm";
import { redirectToForbidden, requireBuyerAccess } from "@/lib/auth/server";
import { getLibraryItemByListingId, LibraryAsset } from "@/lib/library-queries";
import { buildSellerContactHref, getSellerContactEmail } from "@/lib/seller-contact";

type LibraryDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
});

const sizeFormatter = new Intl.NumberFormat("ko-KR", {
  maximumFractionDigits: 1,
});

export async function generateMetadata({ params }: LibraryDetailPageProps) {
  const { id } = await params;

  return {
    title: `${id} 자료 | CodeSwap`,
  };
}

export default async function LibraryDetailPage({ params }: LibraryDetailPageProps) {
  const { id } = await params;
  const buyer = await requireBuyerAccess(`/library/${id}`);
  const item = await getLibraryItemByListingId(id, buyer.id);

  if (!item) {
    redirectToForbidden("purchase", `/library/${id}`);
  }

  const readableAssets = item.assets.filter(isReadableAsset);

  return (
    <main className="library-shell">
      <header className="detail-nav">
        <Link className="back-link" href="/library">
          <ArrowLeft size={18} />
          라이브러리로 돌아가기
        </Link>
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>
      </header>

      <section className="library-detail-hero">
        <p className="eyebrow">PURCHASED PACK</p>
        <h1>{item.listing.title}</h1>
        <p>{item.listing.description}</p>
        <dl className="detail-metrics library-metrics">
          <div>
            <dt>구매일</dt>
            <dd>{dateFormatter.format(new Date(item.purchasedAt))}</dd>
          </div>
          <div>
            <dt>판매자</dt>
            <dd>{item.listing.seller}</dd>
          </div>
          <div>
            <dt>Launch Pack</dt>
            <dd>{item.listing.launchScore}</dd>
          </div>
          <div>
            <dt>주문 상태</dt>
            <dd>
              <OrderStatusBadge status={item.orderStatus} />
            </dd>
          </div>
        </dl>
      </section>

      <section className="library-detail-layout">
        <div className="library-main">
          <section className="detail-section">
            <div className="section-heading">
              <FileArchive size={20} />
              <h2>다운로드 가능한 자료</h2>
            </div>
            <div className="download-list">
              {item.assets.map((asset) => (
                <article key={asset.id}>
                  <div>
                    <strong>{asset.fileName}</strong>
                    <p>
                      {asset.type} · {asset.visibility} · {formatFileSize(asset.sizeBytes)}
                    </p>
                  </div>
                  <DownloadAssetButton assetId={asset.id} />
                </article>
              ))}
            </div>
          </section>

          <section className="detail-section">
            <div className="section-heading">
              <FileText size={20} />
              <h2>문서 본문 미리보기</h2>
            </div>
            <AssetContentPreview assets={readableAssets} />
          </section>

          <section className="detail-section">
            <div className="section-heading">
              <TerminalSquare size={20} />
              <h2>로컬 실행 명령어</h2>
            </div>
            <div className="command-list">
              {item.listing.setupCommands.map((command) => (
                <code key={command}>{command}</code>
              ))}
            </div>
          </section>

          <section className="detail-section">
            <div className="section-heading">
              <KeyRound size={20} />
              <h2>Environment Variable Preview</h2>
            </div>
            <div className="env-list">
              {item.listing.envVars.map((envVar) => (
                <div className="env-item" key={envVar.name}>
                  <code>{envVar.name}</code>
                  <span>{envVar.purpose}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="policy-panel">
          <div className="section-heading">
            <ListChecks size={20} />
            <h2>실행 순서</h2>
          </div>
          <ol className="start-steps">
            <li>소스 ZIP을 다운로드합니다.</li>
            <li>`README`와 `.env.example`을 확인합니다.</li>
            <li>필요한 외부 API 키를 채웁니다.</li>
            <li>로컬 실행 명령어를 순서대로 실행합니다.</li>
          </ol>
          <div className="support-panel">
            <LifeBuoy size={20} />
            <strong>실행 불가 시</strong>
            <p>{item.listing.refundPolicy}</p>
            <Link className="secondary-action" href={`/listings/${item.listing.id}`}>
              상품 상세로 돌아가기
            </Link>
            <Link className="secondary-action" href={`/library/${item.listing.id}/review`}>
              리뷰 작성
            </Link>
            <a
              className="secondary-action"
              href={buildSellerContactHref({
                listingTitle: item.listing.title,
                sellerName: item.listing.seller,
                orderId: item.orderId,
              })}
            >
              판매자에게 문의
            </a>
            <p className="payment-note">문의 수신: {getSellerContactEmail()}</p>
            <SellerInquiryForm
              listingId={item.listing.databaseId}
              listingTitle={item.listing.title}
              orderId={item.orderId}
              sellerName={item.listing.seller}
            />
            {item.orderStatus === "DELIVERED" ? (
              <Link className="danger-action" href={`/library/${item.listing.id}/refund`}>
                환불 요청
              </Link>
            ) : (
              <p className="payment-note">
                {item.refundRequestedAt
                  ? `환불 요청이 ${dateFormatter.format(new Date(item.refundRequestedAt))}에 접수되었습니다.`
                  : "현재 주문 상태에서는 새 환불 요청을 만들 수 없습니다."}
              </p>
            )}
          </div>
        </aside>
      </section>
    </main>
  );
}

function formatFileSize(sizeBytes: number | null) {
  if (!sizeBytes) {
    return "크기 미입력";
  }

  if (sizeBytes < 1024 * 1024) {
    return `${sizeFormatter.format(sizeBytes / 1024)}KB`;
  }

  return `${sizeFormatter.format(sizeBytes / 1024 / 1024)}MB`;
}

function isReadableAsset(asset: LibraryAsset) {
  const fileName = asset.fileName.toLowerCase();
  return (
    ["README", "Setup guide", ".env.example", "Doc sample"].includes(asset.type) ||
    asset.contentType?.startsWith("text/") ||
    fileName.endsWith(".md") ||
    fileName.endsWith(".txt") ||
    fileName.endsWith(".env") ||
    fileName.endsWith(".example")
  );
}
