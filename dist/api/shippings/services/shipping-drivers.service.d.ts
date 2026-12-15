import { DataSource, Repository } from 'typeorm';
import { User } from '../../../entities/users/user.entity';
import { UsersService } from '../../users/users.service';
import { CreateDriverDto } from '../dto/create-driver.dto';
export declare const DRIVER_ROLE_NAME = "Chofer";
export declare class ShippingDriversService {
    private readonly usersService;
    private readonly userRepo;
    private readonly dataSource;
    constructor(usersService: UsersService, userRepo: Repository<User>, dataSource: DataSource);
    createDriver(tenantId: string, callerId: string, dto: CreateDriverDto, unrestricted: boolean): Promise<{
        assigned_warehouses: any;
        billing_branch_id: string | null;
        billing_branch: {
            id: string;
            code: string;
            address: string;
            city: string;
            state: string;
            country: string;
            postal_code: string;
            fiscal_configuration_id: string;
            fiscal_configuration: {
                id: string;
                razon_social: string;
                rfc: string;
            } | null;
        } | null;
        fiscal_configuration_id: string | null;
        primary_billing_branch_id: any;
        assigned_branches: any;
        can_switch_branch: boolean;
        has_all_branches_access: boolean;
        reports?: any;
        manager: {
            id: string;
            email: string | null;
            first_name: string;
            last_name: string;
        } | null;
        is_driver: boolean;
        driver_license_number: string | null;
        driver_rfc: string | null;
        carta_porte_ready: boolean;
        carta_porte_missing: string[];
        id: string;
        email: string | null;
        first_name: string;
        last_name: string;
        phone: string;
        status_id: number;
        status: import("../../../entities/users/user-status.entity").UserStatus;
        language_code: string;
        last_login_at: Date | null;
        created_at: Date;
        is_pos_user: boolean;
        pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
        pos_user_code: number | null;
        pos_can_sell: boolean;
        pos_can_collect: boolean;
        is_employee: boolean;
        employee: any;
        is_manager: boolean;
        is_crm_admin: boolean;
    }>;
    ensureDriverRole(tenantId: string): Promise<string>;
}
