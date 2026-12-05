<Stack gap="sm" p="sm" h="100%">
  <Group justify="space-between" wrap="nowrap">
    <Group gap="xs" wrap="nowrap">
      <ThemeIcon color="yellow" variant="light"><Icon name="server-2" /></ThemeIcon>
      <Stack gap={0}>
        <Text fw={700}>{options.title}</Text>
        <Text size="xs" c="dimmed">Live server dashboard</Text>
      </Stack>
    </Group>
    <RefreshButton label="Refresh Plex stats" />
  </Group>

  {!options.showTotals && !options.showCharts && !options.showBandwidth && !options.showNowPlaying ? (
    <Text size="sm" c="dimmed">Every section is hidden. Turn one on in the widget settings.</Text>
  ) : null}

  {options.showTotals ? [(data.sessions?.MediaContainer?.Metadata ?? [])].map((streams) => (
    <SimpleGrid key="summary" cols={{ base: 2, sm: 4 }} spacing="xs">
      <Paper withBorder p="xs" radius="md">
        <Text size="xs" c="dimmed">Streams</Text>
        <Text size="lg" fw={700}>{status.sessions?.ok ? streams.length : "—"}</Text>
      </Paper>
      <Paper withBorder p="xs" radius="md">
        <Text size="xs" c="dimmed">Transcoding</Text>
        <Text size="lg" fw={700} c={streams.some((s) => s.TranscodeSession?.videoDecision === "transcode") ? "orange" : "bright"}>
          {status.sessions?.ok ? streams.filter((s) => s.TranscodeSession?.videoDecision === "transcode" || s.TranscodeSession?.audioDecision === "transcode").length : "—"}
        </Text>
      </Paper>
      <Paper withBorder p="xs" radius="md">
        <Text size="xs" c="dimmed">Stream bandwidth</Text>
        <Text size="lg" fw={700}>
          {status.sessions?.ok ? (streams.reduce((sum, s) => sum + (Number(s.Session?.bandwidth) || 0), 0) / 1000).toFixed(1) + " Mbps" : "—"}
        </Text>
        <Text size="xs" c="dimmed">
          {status.sessions?.ok ? "LAN " + (streams.filter((s) => s.Session?.location === "lan").reduce((sum, s) => sum + (Number(s.Session?.bandwidth) || 0), 0) / 1000).toFixed(1) + " · WAN " + (streams.filter((s) => s.Session?.location !== "lan").reduce((sum, s) => sum + (Number(s.Session?.bandwidth) || 0), 0) / 1000).toFixed(1) : ""}
        </Text>
      </Paper>
      {[(data.resources?.MediaContainer?.StatisticsResources ?? [])].map((raw) => (raw[0]?.at > raw[raw.length - 1]?.at ? raw[0] : raw[raw.length - 1])).map((latest) => (
        <Paper key="cpu" withBorder p="xs" radius="md">
          <Text size="xs" c="dimmed">Plex / host</Text>
          <Text size="sm" fw={700}>
            {"CPU " + (latest?.processCpuUtilization != null && isFinite(latest.processCpuUtilization) ? Number(latest.processCpuUtilization).toFixed(0) + "%" : "—") + " / " + (latest?.hostCpuUtilization != null && isFinite(latest.hostCpuUtilization) ? Number(latest.hostCpuUtilization).toFixed(0) + "%" : "—")}
          </Text>
          <Text size="sm" fw={700}>
            {"RAM " + (latest?.processMemoryUtilization != null && isFinite(latest.processMemoryUtilization) ? Number(latest.processMemoryUtilization).toFixed(0) + "%" : "—") + " / " + (latest?.hostMemoryUtilization != null && isFinite(latest.hostMemoryUtilization) ? Number(latest.hostMemoryUtilization).toFixed(0) + "%" : "—")}
          </Text>
        </Paper>
      ))}
    </SimpleGrid>
  )) : null}

  {options.showCharts ? (
    status.resources?.loading && !data.resources ? (
      <Skeleton height={options.chartHeight} radius="md" />
    ) : status.resources?.ok === false ? (
      <Alert color="red" title="CPU / memory unavailable">{status.resources.error ?? status.resources.statusText}</Alert>
    ) : (data.resources?.MediaContainer?.StatisticsResources ?? []).length === 0 ? (
      <Text size="sm" c="dimmed">No CPU / memory samples reported.</Text>
    ) : (
      [(data.resources.MediaContainer.StatisticsResources[0].at > data.resources.MediaContainer.StatisticsResources[data.resources.MediaContainer.StatisticsResources.length - 1].at ? data.resources.MediaContainer.StatisticsResources.slice(0, options.chartPoints).reverse() : data.resources.MediaContainer.StatisticsResources.slice(-options.chartPoints)).map((r) => ({ time: Date.toLocaleTimeString(r.at * 1000, "en-US"), cpuPlex: r.processCpuUtilization ?? 0, cpuHost: r.hostCpuUtilization ?? 0, memPlex: r.processMemoryUtilization ?? 0, memHost: r.hostMemoryUtilization ?? 0 }))].map((rows) => (
        <SimpleGrid key="resources" cols={{ base: 1, md: 2 }} spacing="xs">
          <Paper withBorder p="xs" radius="md">
            <Group justify="space-between" wrap="nowrap" gap="xs" mb={4}>
              <Text size="xs" c="dimmed">CPU %</Text>
              <Text size="sm" fw={700}>{"Plex " + (rows[rows.length - 1]?.cpuPlex != null ? Number(rows[rows.length - 1].cpuPlex).toFixed(0) + "%" : "—") + " · Host " + (rows[rows.length - 1]?.cpuHost != null ? Number(rows[rows.length - 1].cpuHost).toFixed(0) + "%" : "—")}</Text>
            </Group>
            <AreaChart h={options.chartHeight} dataKey="time" withDots={false} withLegend yAxisProps={{ domain: [0, 100] }} data={rows} series={[{ name: "cpuPlex", label: "Plex", color: "yellow.6" }, { name: "cpuHost", label: "Host", color: "gray.6" }]} />
          </Paper>
          <Paper withBorder p="xs" radius="md">
            <Group justify="space-between" wrap="nowrap" gap="xs" mb={4}>
              <Text size="xs" c="dimmed">Memory %</Text>
              <Text size="sm" fw={700}>{"Plex " + (rows[rows.length - 1]?.memPlex != null ? Number(rows[rows.length - 1].memPlex).toFixed(0) + "%" : "—") + " · Host " + (rows[rows.length - 1]?.memHost != null ? Number(rows[rows.length - 1].memHost).toFixed(0) + "%" : "—")}</Text>
            </Group>
            <AreaChart h={options.chartHeight} dataKey="time" withDots={false} withLegend yAxisProps={{ domain: [0, 100] }} data={rows} series={[{ name: "memPlex", label: "Plex", color: "yellow.6" }, { name: "memHost", label: "Host", color: "gray.6" }]} />
          </Paper>
        </SimpleGrid>
      ))
    )
  ) : null}

  {options.showBandwidth ? (
    <Paper withBorder p="xs" radius="md">
      <Text size="xs" c="dimmed" mb={4}>{"Server bandwidth (Mbps" + (Number(options.bandwidthTimespan) === 4 ? ", hourly average" : Number(options.bandwidthTimespan) === 3 ? ", daily average" : "") + ")"}</Text>
      <SubFetch requestId="bandwidth" refreshInterval={Number(options.bandwidthTimespan) === 4 ? 300 : Number(options.bandwidthTimespan) === 3 ? 1800 : 5} params={{ since: Math.floor(Date.now() / 1000 / (Number(options.bandwidthTimespan) === 4 ? 3600 : Number(options.bandwidthTimespan) === 3 ? 86400 : 60)) * (Number(options.bandwidthTimespan) === 4 ? 3600 : Number(options.bandwidthTimespan) === 3 ? 86400 : 60) - (Number(options.bandwidthTimespan) === 4 ? (options.chartPoints + 2) * 3600 : Number(options.bandwidthTimespan) === 3 ? (options.chartPoints + 2) * 86400 : options.chartPoints * 6 + 120) }}>
        {(bw) => (bw?.MediaContainer?.StatisticsBandwidth ?? []).length === 0 ? (
          <Text size="sm" c="dimmed">No bandwidth samples reported.</Text>
        ) : (
            [Object.entries((bw.MediaContainer.StatisticsBandwidth[0].at > bw.MediaContainer.StatisticsBandwidth[bw.MediaContainer.StatisticsBandwidth.length - 1].at ? bw.MediaContainer.StatisticsBandwidth.slice(0, options.bandwidthRows) : bw.MediaContainer.StatisticsBandwidth.slice(-options.bandwidthRows)).reduce((acc, b) => ({ ...acc, [b.at]: [(acc[b.at]?.[0] ?? 0) + (b.lan ? b.bytes : 0), (acc[b.at]?.[1] ?? 0) + (b.lan ? 0 : b.bytes)] }), {}))].map((points) => (
              [(Number(options.bandwidthTimespan) !== 6 && points.length > 1 ? points.slice(0, -1) : points).slice(bw.MediaContainer.StatisticsBandwidth.length > options.bandwidthRows && points.length > 1 ? 1 : 0).slice(-options.chartPoints)].map((shown) => (
                [Number(options.bandwidthTimespan) === 4 ? 3600 : Number(options.bandwidthTimespan) === 3 ? 86400 : points.length > 1 ? Math.max(1, (Number(points[points.length - 1][0]) - Number(points[0][0])) / (points.length - 1)) : 6].map((spacing) => (
                  shown.length === 0 ? (
                    <Text key="bandwidth-empty" size="sm" c="dimmed">Not enough complete samples yet.</Text>
                  ) : (
                    <Stack key="bandwidth" gap={4}>
                      <Text size="sm" fw={700}>
                        {(Number(options.bandwidthTimespan) === 4 ? "Last full hour " : Number(options.bandwidthTimespan) === 3 ? "Last full day " : "Now ") + ((shown[shown.length - 1][1][0] + shown[shown.length - 1][1][1]) * 8 / spacing / 1000000).toFixed(1) + " Mbps · LAN " + (shown[shown.length - 1][1][0] * 8 / spacing / 1000000).toFixed(1) + " · WAN " + (shown[shown.length - 1][1][1] * 8 / spacing / 1000000).toFixed(1)}
                      </Text>
                      <AreaChart
                        h={options.chartHeight}
                        dataKey="time"
                        withDots={false}
                        withLegend
                        type="stacked"
                        data={shown.map((e) => ({ time: Number(options.bandwidthTimespan) === 3 ? Date.toLocaleDateString(Number(e[0]) * 1000, "en-US") : Number(options.bandwidthTimespan) === 4 ? Date.toLocaleDateString(Number(e[0]) * 1000, "en-US").slice(0, -5) + " " + Date.toLocaleTimeString(Number(e[0]) * 1000, "en-US").replace(":00:00", "") : Date.toLocaleTimeString(Number(e[0]) * 1000, "en-US"), lan: Math.round((e[1][0] * 8) / spacing / 10000) / 100, wan: Math.round((e[1][1] * 8) / spacing / 10000) / 100 }))}
                        series={[{ name: "lan", label: "LAN", color: "blue.6" }, { name: "wan", label: "WAN", color: "teal.6" }]}
                      />
                    </Stack>
                  )
                ))
              ))
            ))
        )}
      </SubFetch>
    </Paper>
  ) : null}

  {options.showNowPlaying ? [(data.sessions?.MediaContainer?.Metadata ?? [])].map((streams) => (
    <Group key="now-playing-header" justify="space-between" wrap="wrap" gap="xs">
      <Text size="xs" c="dimmed" fw={600}>NOW PLAYING</Text>
      <Text size="xs" fw={600}>
        {status.sessions?.ok ? streams.length + (streams.length === 1 ? " stream" : " streams") + " · " + streams.filter((s) => s.TranscodeSession?.videoDecision === "transcode" || s.TranscodeSession?.audioDecision === "transcode").length + " transcoding · " + (streams.reduce((sum, s) => sum + (Number(s.Session?.bandwidth) || 0), 0) / 1000).toFixed(1) + " Mbps (LAN " + (streams.filter((s) => s.Session?.location === "lan").reduce((sum, s) => sum + (Number(s.Session?.bandwidth) || 0), 0) / 1000).toFixed(1) + " · WAN " + (streams.filter((s) => s.Session?.location !== "lan").reduce((sum, s) => sum + (Number(s.Session?.bandwidth) || 0), 0) / 1000).toFixed(1) + ")" : ""}
      </Text>
    </Group>
  )) : null}
  {!options.showNowPlaying ? null : status.sessions?.loading && !data.sessions ? (
    <Stack gap="xs"><Skeleton height={56} radius="md" /><Skeleton height={56} radius="md" /></Stack>
  ) : status.sessions?.ok === false ? (
    <Alert color="red" title="Plex is unavailable">{status.sessions.error ?? status.sessions.statusText}</Alert>
  ) : (data.sessions?.MediaContainer?.Metadata ?? []).length === 0 ? (
    <Text size="sm" c="dimmed">Nothing is playing right now.</Text>
  ) : (
    <ScrollArea.Autosize mah={options.sessionListHeight} type="auto">
      <Stack gap="xs">
        {data.sessions.MediaContainer.Metadata.map((s) => (
          <Paper key={s.sessionKey ?? s.Session?.id ?? s.ratingKey} withBorder p="xs" radius="md">
            <Stack gap={4}>
              <Group justify="space-between" wrap="nowrap" gap="xs">
                <Stack gap={0} style={{ minWidth: 0 }}>
                  <Text size="sm" fw={600} lineClamp={1}>
                    {s.type === "episode" ? (s.grandparentTitle ?? "") + " · S" + (s.parentIndex ?? "?") + "E" + (s.index ?? "?") + " · " + (s.title ?? "") : s.type === "track" ? (s.grandparentTitle ?? "") + " — " + (s.title ?? "") : (s.title ?? "Unknown") + (s.year ? " (" + s.year + ")" : "")}
                  </Text>
                  <Text size="xs" c="dimmed" lineClamp={1}>
                    {(s.User?.title ?? "Unknown user") + " · " + (s.Player?.title ?? s.Player?.product ?? "Unknown player") + (s.Player?.state ? " · " + s.Player.state : "")}
                  </Text>
                </Stack>
                <Group gap={4} wrap="nowrap">
                  <Badge size="xs" variant="light" color={s.TranscodeSession?.videoDecision === "transcode" ? "orange" : s.TranscodeSession ? "blue" : "green"}>
                    {s.TranscodeSession?.videoDecision === "transcode" ? "Transcode" : s.TranscodeSession ? (s.TranscodeSession.videoDecision === "copy" ? "Direct stream" : "Transcode audio") : "Direct play"}
                  </Badge>
                  <Badge size="xs" variant="outline" color={s.Session?.location === "lan" ? "gray" : "teal"}>
                    {s.Session?.location === "lan" ? "LAN" : "WAN"}
                  </Badge>
                </Group>
              </Group>
              <Progress size="sm" color={s.Player?.state === "paused" ? "gray" : "yellow"} value={Number(s.duration) > 0 ? Math.min(100, (Number(s.viewOffset) || 0) / Number(s.duration) * 100) : 0} />
              <Group justify="space-between" gap="xs">
                <Text size="xs" c="dimmed">
                  {(s.Media?.[0]?.videoResolution ? s.Media[0].videoResolution.toUpperCase() + " · " : "") + (Number(s.Session?.bandwidth) > 0 ? (Number(s.Session.bandwidth) / 1000).toFixed(1) + " Mbps" : "bandwidth —")}
                </Text>
                <Text size="xs" c="dimmed">
                  {s.TranscodeSession?.speed != null && isFinite(s.TranscodeSession.speed) ? "speed " + Number(s.TranscodeSession.speed).toFixed(1) + "x" + (s.TranscodeSession.throttled ? " (throttled)" : "") : ""}
                </Text>
              </Group>
            </Stack>
          </Paper>
        ))}
      </Stack>
    </ScrollArea.Autosize>
  )}
</Stack>
