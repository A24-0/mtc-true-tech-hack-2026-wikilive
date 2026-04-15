package com.project.MTShack.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "pages")
@Getter
@Setter
@NoArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(onlyExplicitlyIncluded = true)
public class Page {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @EqualsAndHashCode.Include
    @ToString.Include
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_page_id")
    private Page parentPage;

    @OneToMany(mappedBy = "parentPage", fetch = FetchType.LAZY)
    @OrderBy("createdAt ASC")
    private List<Page> childPages = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_from_template_id")
    private PageTemplate createdFromTemplate;

    @Column(name = "title", nullable = false)
    @ToString.Include
    private String title;

    @Column(name = "description", nullable = false, columnDefinition = "text")
    private String description = "";

    @Column(name = "current_revision", nullable = false)
    private long currentRevision;

    @Column(name = "last_autosaved_at")
    private Instant lastAutosavedAt;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "updated_by")
    private User updatedBy;

    @OneToMany(mappedBy = "page", fetch = FetchType.LAZY)
    @OrderBy("position ASC")
    private List<Block> blocks = new ArrayList<>();

    @OneToMany(mappedBy = "page", fetch = FetchType.LAZY)
    @OrderBy("versionNo DESC")
    private List<PageVersion> versions = new ArrayList<>();

    @OneToMany(mappedBy = "page", fetch = FetchType.LAZY)
    @OrderBy("createdAt ASC")
    private List<Comment> comments = new ArrayList<>();

    @OneToMany(mappedBy = "sourcePage", fetch = FetchType.LAZY)
    @OrderBy("createdAt DESC")
    private List<PageLink> outgoingLinks = new ArrayList<>();

    @OneToMany(mappedBy = "targetPage", fetch = FetchType.LAZY)
    @OrderBy("createdAt DESC")
    private List<PageLink> backlinks = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
