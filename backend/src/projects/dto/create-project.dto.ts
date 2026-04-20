import { IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateProjectDto {
    @IsString()
    name: string;

    @IsOptional()
    @IsUUID()
    ownerId?: string;
}
