'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  Users,
  Search,
  UserCircle
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Personnel } from '../types';
import { Department } from '@/features/departments';

interface PersonnelListPanelProps {
  personnel: Personnel[];
  departments: Department[];
  onAdd: () => void;
  onEdit: (personnel: Personnel) => void;
  onDelete: (personnel: Personnel) => void;
  className?: string;
}

export function PersonnelListPanel({
  personnel,
  departments,
  onAdd,
  onEdit,
  onDelete,
  className,
}: PersonnelListPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const departmentMap = useMemo(() => {
    const map = new Map<string, string>();
    departments.forEach(d => map.set(d.id, d.name));
    return map;
  }, [departments]);

  const filteredPersonnel = useMemo(() => {
    if (!searchQuery.trim()) return personnel;
    const query = searchQuery.toLowerCase();
    return personnel.filter(p => 
      p.name.toLowerCase().includes(query) || 
      p.role.toLowerCase().includes(query) ||
      (p.email && p.email.toLowerCase().includes(query))
    );
  }, [personnel, searchQuery]);

  return (
    <Card className={className}>
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Personnel Directory</CardTitle>
            <CardDescription>Manage company employees and stakeholders</CardDescription>
          </div>
          <Button onClick={onAdd} size="sm">
            <Plus className="w-4 h-4 mr-1" />
            Add
          </Button>
        </div>
        <div className="pt-2 relative">
          <Search className="w-4 h-4 absolute left-3 top-5 text-muted-foreground" />
          <Input 
            placeholder="Search by name, role or email..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-muted/50"
          />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {personnel.length === 0 ? (
          <div className="text-center py-10 px-4 text-muted-foreground">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-40 shrink-0" />
            <p className="text-sm">No personnel configured yet.</p>
            <p className="text-xs mt-1">Add personnel directly or they will be seeded here dynamically.</p>
            <Button variant="link" size="sm" onClick={onAdd} className="mt-2">
              Add first employee
            </Button>
          </div>
        ) : filteredPersonnel.length === 0 ? (
           <div className="text-center py-10 text-muted-foreground">
             <p className="text-sm">No personnel match your search.</p>
           </div>
        ) : (
          <ScrollArea className="h-[450px]">
            <div className="divide-y">
              {filteredPersonnel.map(person => (
                <div key={person.id} className="group flex items-center justify-between p-4 hover:bg-muted/40 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <UserCircle className="w-6 h-6 text-primary/70" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-medium text-sm leading-none mb-1.5 flex items-center gap-2">
                        {person.name}
                        {person.seniority && (
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 capitalize font-normal border-primary/20 text-primary/80">
                            {person.seniority}
                          </Badge>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {person.role} 
                        {person.department_id && departmentMap.get(person.department_id) && ` • ${departmentMap.get(person.department_id)}`}
                      </span>
                      {person.email && (
                        <span className="text-xs text-muted-foreground opacity-80 mt-0.5">{person.email}</span>
                      )}
                    </div>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-[160px]">
                      <DropdownMenuItem onClick={() => onEdit(person)}>
                        <Pencil className="w-4 h-4 mr-2" />
                        Edit details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onDelete(person)} className="text-destructive">
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete profile
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
