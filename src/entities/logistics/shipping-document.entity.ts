import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import type { OrderDocumentKind } from '../sales-orders/order-document.entity';

export const SHIPPING_DOCUMENT_STATUSES = ['pending', 'received', 'missing'] as const;
export type ShippingDocumentStatus = (typeof SHIPPING_DOCUMENT_STATUSES)[number];

/** Renglón de la hoja del chofer: documento que se llevó y cómo regresó a Caja. */
@Entity('shipping_documents')
@Index('uq_shipping_documents_order', ['shipping_id', 'sales_order_id'], { unique: true })
@Index('idx_shipping_documents_tenant', ['tenant_id'])
export class ShippingDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  shipping_id: string;

  @Column({ type: 'varchar', length: 36 })
  sales_order_id: string;

  @Column({ type: 'varchar', length: 40 })
  folio: string;

  @Column({ type: 'varchar', length: 2 })
  kind: OrderDocumentKind;

  @Column({ type: 'boolean', default: false })
  collects_cash: boolean;

  /** Efectivo por cobrar al salir (lo impreso en la hoja). */
  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  amount_due: number;

  @Column({ type: 'varchar', length: 10, default: 'pending' })
  status: ShippingDocumentStatus;

  /** Lo que debía entregar al cerrar, ya sin lo que el cliente no quiso. */
  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  amount_expected: number | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  amount_received: number | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  notes: string | null;

  @Column({ type: 'timestamp', nullable: true })
  checked_at: Date | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  checked_by: string | null;

  /** Pago registrado en la orden al cerrar. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  payment_id: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
